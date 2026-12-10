//! Nucleo de cuentas de RUTA en Rust (candidato 3). Sin crates, sin wasm-bindgen:
//! una sola funcion exportada `calc(ptr, len)` que recibe un pedido de texto y devuelve texto.
//!   T\n<rubro>|<origen>|<sem>|<centavos>\n...        -> ok:<total>
//!   R\n<filas igual>                                  -> ok:<min>,<prob>,<max>
//!   M\n<centavos>|<de>|<a>|<valorUSD o ->|<valorCLP o ->  -> ok:<centavos>
//! Error: err:<codigo>. Plata en centavos enteros, i128, redondeo .5 hacia arriba una sola vez.

use std::slice;

fn incert(rubro: &str, origen: &str) -> Option<i128> {
    Some(match (rubro, origen) {
        ("nafta", "supuesto") => 20, ("nafta", "oficial") => 5, ("nafta", "web") => 10, ("nafta", "manual") => 10,
        ("peajes", "manual") => 10,
        ("cruce de frontera", "supuesto") => 20,
        ("micro", "supuesto") => 25,
        ("avion", "supuesto") => 35,
        ("alojamiento", "cotizacion") => 5, ("alojamiento", "web") => 15, ("alojamiento", "guardado") => 25,
        ("alojamiento", "ia") => 25, ("alojamiento", "supuesto") => 40, ("alojamiento", "manual") => 10,
        ("noches de paso", "supuesto") => 40,
        ("comida", "supuesto") => 25, ("comida", "manual") => 10,
        ("actividades", "guardado") => 20, ("actividades", "web") => 15, ("actividades", "supuesto") => 30,
        ("actividades", "manual") => 10,
        _ => return None,
    })
}

fn centavos(s: &str) -> Result<i128, &'static str> {
    if s.is_empty() || s.len() > 18 || !s.bytes().all(|b| b.is_ascii_digit()) { return Err("centavos_invalidos"); }
    s.parse::<i128>().map_err(|_| "centavos_invalidos")
}

fn dividir(a: i128, b: i128) -> i128 { (2 * a + b) / (2 * b) }

fn fraccion(moneda: &str, valor: &str) -> Result<(i128, i128), &'static str> {
    match moneda {
        "ARS" => Ok((1, 1)),
        "USD" | "CLP" => {
            if valor == "-" { return Err("cotizacion_faltante"); }
            let (ent, dec) = match valor.split_once('.') { Some((e, d)) => (e, d), None => (valor, "") };
            let digitos = |t: &str| t.bytes().all(|b| b.is_ascii_digit());
            if ent.is_empty() || !digitos(ent) || !digitos(dec) || (valor.contains('.') && dec.is_empty()) || valor.len() > 24 {
                return Err("cotizacion_invalida");
            }
            let n: i128 = format!("{ent}{dec}").parse().map_err(|_| "cotizacion_invalida")?;
            if n <= 0 { return Err("cotizacion_invalida"); }
            Ok((n, 10i128.pow(dec.len() as u32)))
        }
        _ => Err("moneda_desconocida"),
    }
}

fn filas(lineas: &[&str]) -> Result<(i128, i128, i128), &'static str> {
    let (mut pr, mut mn, mut mx) = (0i128, 0i128, 0i128);
    for l in lineas {
        let c: Vec<&str> = l.split('|').collect();
        if c.len() != 4 { return Err("centavos_invalidos"); }
        let v = centavos(c[3])?;
        let mut p = incert(c[0], c[1]).ok_or("rubro_origen_desconocido")?;
        if c[1] == "guardado" && c[2] == "rojo" && p < 40 { p = 40; }
        pr += v; mn += v * (100 - p); mx += v * (100 + p);
    }
    Ok((dividir(mn, 100), pr, dividir(mx, 100)))
}

fn atender(pedido: &str) -> Result<String, &'static str> {
    let mut it = pedido.split('\n');
    let tipo = it.next().unwrap_or("");
    let resto: Vec<&str> = it.filter(|l| !l.is_empty()).collect();
    match tipo {
        "T" => {
            let mut s = 0i128;
            for l in &resto { s += centavos(l.split('|').nth(3).unwrap_or(""))?; }
            Ok(s.to_string())
        }
        "R" => { let (a, b, c) = filas(&resto)?; Ok(format!("{a},{b},{c}")) }
        "M" => {
            let c: Vec<&str> = resto.first().unwrap_or(&"").split('|').collect();
            if c.len() != 5 { return Err("centavos_invalidos"); }
            let v = centavos(c[0])?;
            let (nd, dd) = fraccion(c[1], if c[1] == "USD" { c[3] } else { c[4] })?;
            let (na, da) = fraccion(c[2], if c[2] == "USD" { c[3] } else { c[4] })?;
            Ok(dividir(v * nd * da, dd * na).to_string())
        }
        _ => Err("centavos_invalidos"),
    }
}

#[no_mangle]
pub extern "C" fn reservar(len: usize) -> *mut u8 {
    let mut v: Vec<u8> = Vec::with_capacity(len);
    let p = v.as_mut_ptr();
    std::mem::forget(v);
    p
}

/// Devuelve (ptr << 32) | len de la respuesta (en memoria que el llamador no libera: el motor se descarta entero).
#[no_mangle]
pub extern "C" fn calc(ptr: *const u8, len: usize) -> u64 {
    let entrada = unsafe { slice::from_raw_parts(ptr, len) };
    let texto = std::str::from_utf8(entrada).unwrap_or("");
    let salida = match atender(texto) { Ok(s) => format!("ok:{s}"), Err(e) => format!("err:{e}") };
    let b = salida.into_bytes().into_boxed_slice();
    let (p, l) = (b.as_ptr() as u64, b.len() as u64);
    std::mem::forget(b);
    (p << 32) | l
}
