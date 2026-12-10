# Guía para el dueño: Cloudflare y el dominio (paso a paso)

Esto lo tenés que hacer vos: son tus cuentas y Claude no puede tocarlas. Son **dos cosas independientes**. La app se publica igual
en una dirección `*.workers.dev` aunque no hagas la parte B, así que **empezá por la A**.

Qué es cada cosa, en simple: Cloudflare es la empresa que va a «alojar» la app y que la CI (el robot de GitHub) usa para
publicar solo. Para que el robot publique, necesita una **llave** (el «token»). La hacemos con permiso solo para publicar esta
app, nada más. Si algún día se filtra, la borrás y listo.

## Parte A: la llave para que el robot publique (hacela primero)

**A1. Cuenta de Cloudflare.** Entrá a <https://dash.cloudflare.com/sign-up>. Si ya tenés cuenta, entrá a <https://dash.cloudflare.com/login>.
El plan es el gratis («Free»). Vas a ver un panel con un menú a la izquierda.

**A2. Anotá el «Account ID».** En <https://dash.cloudflare.com> entrá a «Workers & Pages». A la derecha vas a ver «Account ID»
con un botón de copiar. Copialo y guardalo en un lugar privado (no es secreto fuerte, pero tampoco lo publiques).

**A3. Crear la llave.** Abrí <https://dash.cloudflare.com/profile/api-tokens> y tocá **Create Token** (Crear token).
(La ayuda oficial es esta: <https://developers.cloudflare.com/fundamentals/api/get-started/create-token/>.)
1. En la lista de plantillas buscá **«Edit Cloudflare Workers»** y tocá **Use template**.
2. En «Account Resources» elegí tu cuenta (no «All accounts»). En «Zone Resources» dejá «All zones» **solo si más adelante vas a usar el
   dominio**; si no, podés elegir tu zona o dejarlo así, es lo que ofrece la plantilla.
3. Tocá **Continue to summary** y después **Create Token**.
4. Vas a ver el token **una sola vez**. Tocá **Copy**. Si cerrás sin copiar, hay que hacerlo de nuevo.
   *Nombres exactos de permisos: los nombres cambian de vez en cuando; si algo no coincide con esta guía, mandame una captura.*

**A4. Guardarla en GitHub (cuando el repositorio exista).** Te aviso cuando `luismarceloescudero-debug/ruta` esté creado. Entonces:
1. Entrá a <https://github.com/luismarceloescudero-debug/ruta/settings/secrets/actions>.
2. Tocá **New repository secret**. En «Name» escribí exactamente `CLOUDFLARE_API_TOKEN`. En «Secret» pegá el token. **Add secret**.
3. Otra vez **New repository secret**: Name `CLOUDFLARE_ACCOUNT_ID`, Secret el Account ID del paso A2. **Add secret**.
4. **No me pegues el token en el chat.** Con los dos secretos cargados, avisame «listo» y la CI publica sola.

## Parte B: el dominio `condorlabs.com.ar` (después; no bloquea nada)

Plan: el dominio sigue comprado en NIC.ar, pero le decimos a NIC.ar que **las direcciones las maneje Cloudflare**. Eso se llama
«delegar». Después `ruta.condorlabs.com.ar` será la app y `consultas.condorlabs.com.ar` el correo.
Lo que sigue sale de la ayuda oficial de NIC.ar (<https://nic.ar/es/ayuda/instructivos/delegacion-de-dominios>), que leí hoy;
**delegar no tiene costo** según su sección de preguntas frecuentes.

**B1. Agregar el dominio en Cloudflare.** En <https://dash.cloudflare.com> tocá **Add a domain** (Agregar un dominio, o «Onboard a domain»),
escribí `condorlabs.com.ar`, elegí el plan **Free** y seguí. Cloudflare puede ofrecer copiar registros existentes; aceptá.
Al final te muestra **dos «nameservers»**, algo como `xxxx.ns.cloudflare.com` y `yyyy.ns.cloudflare.com`. **Copiá los dos exactos.**
(Guía oficial: <https://developers.cloudflare.com/fundamentals/manage-domains/add-site/>.) *No verificado: que Cloudflare acepte
dominios `.com.ar` en el plan gratis; si dice que no, avisame y vemos otra vía.*

**B2. Delegar en NIC.ar.**
1. Entrá a <https://nic.ar>, tocá **INGRESO** y entrá con tu CUIT/CUIL y Clave Fiscal.
2. En tu **Lista de dominios**, buscá `condorlabs.com.ar` y tocá el botón **Delegar**.
3. Tocá **Agregar nueva delegación**. Cargá el primer nameserver de Cloudflare (solo el nombre, sin IP) y repetí para el segundo.
   NIC.ar pide **al menos dos**.
4. Tocá **Ejecutar cambios**.
5. NIC.ar te avisa si aprueba o rechaza el trámite en **Notificaciones de Trámites a Distancia**. Puede tardar; la propagación suele
   demorar hasta unas 24 horas.
Si el dominio está vencido, primero hay que renovarlo: con el dominio vencido NIC.ar no deja delegar.

**B3. Confirmar en Cloudflare.** Volvé a Cloudflare, abrí `condorlabs.com.ar` y tocá **Check nameservers now**. Cuando diga **Active**,
avisame: yo conecto `ruta.condorlabs.com.ar` a la app (y más adelante el correo `consultas.`, que lleva SPF, DKIM y DMARC).

## Qué me tenés que avisar
1. «Listo A4» (secretos cargados) → publico en vivo.
2. «Zona activa» (después de B3) → conecto el subdominio.
3. El modelo de tu celular Android (para cronometrar la app en tu equipo real).
