# 0003. Uso sin conexión con sincronización propia

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

La app hoy guarda todo en el dispositivo y funciona sin internet. Al sumar cuentas no queremos perder eso: se usa en el gimnasio y en lugares con mala señal.

## Opciones consideradas

1. **App siempre conectada:** la API es la única fuente; sin señal no se puede guardar.
2. **Librería de sincronización** (por ejemplo, PowerSync con Supabase).
3. **Sincronización propia:** la app trabaja contra su base local y sincroniza con la API.

## Decisión

Opción 3. La app sigue leyendo y escribiendo en su base local. Los cambios quedan en una lista de pendientes y se sincronizan cuando hay conexión:

- **Enviar:** la app manda un lote de cambios. La API los guarda si son más nuevos que lo que tiene (gana la fecha de modificación más reciente) y asigna una versión de servidor creciente.
- **Recibir:** la app pide los cambios con versión mayor a la última que recibió.
- Los identificadores los genera el dispositivo (UUID) y los borrados son lógicos, así que reenviar un lote es seguro.
- **Claves naturales:** algunos tipos no pueden repetirse por contenido (un día por fecha, una comida por fecha y tipo). Si dos dispositivos crearon el mismo día sin conexión, queda el más reciente y el otro se marca como borrado, así todos los dispositivos lo eliminan. La base lo garantiza con un índice único sobre los registros vivos.
- **Orden de las versiones:** los envíos de un mismo usuario se procesan de a uno (bloqueo por usuario en la transacción). Así un dispositivo nunca se saltea un cambio que se confirmó después de haber recibido una versión mayor.

## Consecuencias

- La app no depende de la red para nada salvo el primer inicio de sesión.
- La API queda simple de escalar: dos endpoints de sincronización y validación por módulo.
- Si el mismo registro se edita en dos dispositivos sin conexión, queda la última versión. Para un solo usuario con pocos dispositivos es aceptable.
- Se descarta la librería porque dejaría a la API en un rol secundario y el modelo de datos es lo bastante simple para resolverlo con código propio.
