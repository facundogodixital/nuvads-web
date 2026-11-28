-- Los mails de la lista de espera de la landing. Si alguien se anota dos veces, queda una sola fila.
CREATE TABLE IF NOT EXISTS waitlist_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
