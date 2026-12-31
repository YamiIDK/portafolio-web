# Portafolio de Cristian Gallardo

Web publicada en https://yamiidk.github.io/portafolio-web/. Es HTML, CSS y JavaScript, sin compilación.

## Verla en local

    python3 -m http.server 8000

## Añadir un proyecto

1. Crea `proyectos/<id>/` con una captura y un `project.json` (copia uno existente). El `<id>` lleva solo letras, números y guiones.
2. `servicio`: `landing`, `automatizacion` o `sistema`.
3. `tipo`: `demo`, `practica`, `prueba` (prueba técnica) o `cliente`. Una demo se marca siempre como demo. Vacío oculta la etiqueta.
4. Escribe `titulo`, `problema` y `solucion` en `es`, `pt` y `en`.
5. Para mostrarlo en la portada, añade el `<id>` a `projects-list.json`. El orden de esa lista es el de la página.

Un proyecto que no esté en la lista también tiene su propia página:

    proyecto.html?id=<id>&lang=pt

Ese es el enlace que se manda con una propuesta.
