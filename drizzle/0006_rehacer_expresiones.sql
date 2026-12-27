-- Las expresiones de varias palabras se habían guardado con la traducción de una sola parte
-- ("here for a hang" → "pasar el rato"). Se borran para que se vuelvan a pedir la próxima vez.
-- Es solo el diccionario compartido: no toca las palabras de ningún usuario.
DELETE FROM "dictionary_entries" WHERE position(' ' in "word") > 0;
