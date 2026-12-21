# RaspNAS — dokumentacja REST API

API jest serwerem Flask NAS dla aplikacji frontend. Operacje SMB, kont użytkowników i grup, konfiguracja Samba oraz baza SQLite są obsługiwane przez backend.

## 1. Podstawowe zasady

- Należy uruchamiać na maszynie wirtualnej
- Należy uruchamiać z sudo
- Do działania wymaga Samby
- Format zwykłych odpowiedzi: `application/json`
- Ciało żądań JSON: nagłówek `Content-Type: application/json`
- Wysyłanie pliku: `multipart/form-data`
- Pobieranie pliku: odpowiedź binarna `send_file`
- Wszystkie endpointy oprócz `/auth/login` wymagają zalogowania
- Endpointy `/admin/*` wymagają dodatkowo roli administratora

### 1.1. JWT i cookie

Po zalogowaniu backend zapisuje token JWT w pliku cookie. Frontend nie powinien odczytywać lub ręcznie wysyłać tokenu.

Przy żądaniach do endpointów chronionych klient powinien:

- wysyłać cookie sesji,
- nie przekazywać tokenu jako `Authorization: Bearer`,
- używać tego samego klienta HTTP zachowującego cookie, np. klienta z `credentials` w przeglądarce.

Domyślnie nazwa cookie jest zarządzana przez Flask-JWT-Extended i ma wartość `access_token_cookie`.

Token JWT zawiera:

- `sub`: identyfikator użytkownika w tabeli `users`,
- `jti`: unikalny identyfikator tokenu,
- `exp`: czas wygaśnięcia,
- `username`: nazwę użytkownika,
- `isAdmin`: informację o roli administratora.

Wylogowanie lub unieważnienie sesji usuwa dostępny cookie i blokuje `jti` w bazie `revoked_tokens`.

### 1.2. Zmiany globalne sesji

Po dodaniu, usunięciu lub zmianie użytkownika, zmianie grupy lub zmianie konfiguracji Samba/systemu share backend unieważnia sesje wszystkich użytkowników poza sesją administratora wykonującego operację.

Frontend powinien po otrzymaniu odpowiedzi `401` lub `403` przenieść użytkownika do ekranu logowania.

### 1.3. Typowe błędy

```json
{"error":"Treść błędu"}
```

| Kod | Znaczenie |
|---|---|
| `400` | Niepoprawne lub brakujące dane |
| `401` | Brak zalogowania, niepoprawne dane logowania lub unieważniony token |
| `403` | Zalogowany użytkownik nie ma wymaganej roli/prawa |
| `404` | Użytkownik, share lub plik nie istnieje |
| `409` | Konflikt unikalnej nazwy użytkownika albo bazy |
| `500` | Wewnętrzny błąd serwera |

## 2. Autoryzacja

### POST `/auth/login`

Loguje użytkownika i ustawia cookie JWT.

Nagłówki:

```http
Content-Type: application/json
```

Ciało:

```json
{
  "username": "admin",
  "password": "admin"
}
```

Prawidłowa odpowiedź — `200 OK`:

```json
{
  "message": "Logged in"
}
```

Odpowiedź ustawia cookie sesji.

Błędy:

- `400` — niepoprawne JSON lub brak nazwy/hasła,
- `401` — niepoprawne dane logowania.

Przykład:

```javascript
await fetch("http://serwer:5000/auth/login", {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ username: "admin", password: "admin" })
});
```

### GET `/auth/logout`

Wylogowuje bieżącego użytkownika i usuwa cookie JWT.

Wymaga zalogowania.

Odpowiedź — `200 OK`:

```json
{
  "message": "Logged out"
}
```

Przykład:

```javascript
await fetch("http://serwer:5000/auth/logout", {
  method: "GET",
  credentials: "include"
});
```

## 3. Storage

Prawa odczytu i zapisu pochodzą z konfiguracji Samba. Backend weryfikuje je po ID użytkownika w tokenie JWT.

### GET `/storage/getmydisk`

Zwraca wszystkie share dostępne zalogowanemu użytkownikowi, poziom dostępu oraz rekurencyjną strukturę katalogów i plików.

Nie zwraca konfiguracji Samba ani fizycznych ścieżek serwera.

Wymaga zalogowania.

Odpowiedź — `200 OK`:

```json
{
  "shares": [
    {
      "name": "Dokumenty",
      "access": "write",
      "contents": [
        {
          "name": "projekty",
          "type": "directory",
          "children": [
            {
              "name": "inzynierka",
              "type": "directory",
              "children": [
                {
                  "name": "raport.pdf",
                  "type": "file",
                  "size": 248192
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

Pole `access` ma wartość:

- `read` — dostęp do przeglądania i pobierania,
- `write` — dodatkowo dostęp do tworzenia folderów i plików.

Przykład:

```javascript
const response = await fetch("http://serwer:5000/storage/getmydisk", {
  credentials: "include"
});
const data = await response.json();
```

### POST `/storage/mkdir`

Tworzy katalog wewnątrz share, do którego użytkownik ma prawo zapisu.

Wymaga zalogowania i prawa `write`.

Ciało:

```json
{
  "share": "Dokumenty",
  "path": "projekty/inzynierka"
}
```

Prawidłowa odpowiedź — `201 Created`:

```json
{
  "success": true
}
```

Błędy:

```json
{
  "success": false,
  "error": "Write access denied"
}
```

- `400` — brak danych lub próba wyjścia poza share,
- `403` — brak prawa zapisania,
- `404` — share nie istnieje.

Odpowiedzi nie zawierają fizycznej ścieżki na serwerze.

### POST `/storage/put`

Wysyła jeden plik do share z prawem zapisu.

Wymaga zalogowania i prawa `write`.

Nagłówki:

```http
Content-Type: multipart/form-data
```

Pola multipart:

- `share`: nazwa share,
- `path`: docelowa ścieżka pliku względem share,
- `file`: przesyłany plik.

Przykładowe żądanie JavaScript:

```javascript
const form = new FormData();
form.append("share", "Dokumenty");
form.append("path", "projekty/report.pdf");
form.append("file", selectedFile);

await fetch("http://serwer:5000/storage/put", {
  method: "POST",
  credentials: "include",
  body: form
});
```

Prawidłowa odpowiedź — `201 Created`:

```json
{
  "success": true
}
```

Błędy:

```json
{
  "success": false,
  "error": "Write access denied"
}
```

- `400` — brak pola lub próba wyjścia poza share,
- `403` — brak prawa zapisania,
- `404` — share nie istnieje.

Odpowiedzi nie zawierają fizycznej ścieżki na serwerze.

### POST `/storage/get`

Pobiera plik z share dostępnego użytkownikowi. Nazwa share i ścieżka pliku są przekazywane w JSON, a nie w URL.

Wymaga zalogowania i prawa odczytu/share view.

Ciało:

```json
{
  "share": "Dokumenty",
  "path": "projekty/report.pdf"
}
```

Frontend:

```javascript
const response = await fetch("http://serwer:5000/storage/get", {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    share: "Dokumenty",
    path: "projekty/report.pdf"
  })
});
const blob = await response.blob();
```

Prawidłowa odpowiedź — plik jako załącznik.

Błędy JSON:

- `400` — brak `share` lub `path`, albo ścieżka poza share,
- `403` — brak prawa odczytu,
- `404` — share lub plik nie istnieje.

Błędy mają format:

```json
{
  "success": false,
  "error": "File not found"
}
```

## 4. Administracja użytkownikami

Wszystkie endpointy w tej sekcji wymagają cookie i roli administratora.

### POST `/admin/useradd`

Tworzy użytkownika jednocześnie w bazie, systemie i Samba.

Ciało:

```json
{
  "username": "jan",
  "password": "tajne-haslo",
  "email": "jan@example.com",
  "isAdmin": false
}
```

Pola:

- `username` — wymagane,
- `password` — wymagane,
- `email` — opcjonalne,
- `isAdmin` — opcjonalne, domyślnie `false`.

Odpowiedź — `201 Created`:

```json
{
  "id": 2,
  "username": "jan"
}
```

Błędy:

- `400` — brak danych lub błąd systemu/Samba,
- `409` — nazwa użytkownika już istnieje.

### POST `/admin/userdel`

Usuwa użytkownika z Samba, systemu i bazy SQLite.

Ciało:

```json
{
  "id": 2
}
```

Odpowiedź — `200 OK`:

```json
{
  "message": "User deleted",
  "id": 2
}
```

Błędy:

- `400` — błąd usuwania,
- `404` — użytkownik nie istnieje.

### GET `/admin/getusers`

Zwraca użytkowników NASowych, bez kont systemowych, które nie są dodane do bazy.

Odpowiedź — `200 OK`:

```json
{
  "users": [
    {
      "id": 1,
      "username": "admin",
      "email": null,
      "isAdmin": 1
    }
  ]
}
```

### POST `/admin/usermod`

Zmienia dane istniejącego użytkownika. `isAdmin` może awansować lub zdegradować użytkownika.

Ciało; wszystkie pola poza `id` są opcjonalne:

```json
{
  "id": 2,
  "username": "jan-nowy",
  "password": "nowe-haslo",
  "email": "nowy@example.com",
  "isAdmin": true
}
```

Odpowiedź — `200 OK`:

```json
{
  "message": "User modified",
  "id": 2
}
```

Zmiany dotyczą bazy, konta systemowego i Samba zgodnie z przesłanymi polami.

Błędy:

- `400` — brak JSON albo błąd integracji,
- `404` — użytkownik nie istnieje,
- `409` — nazwa użytkownika jest już zajęta.

### POST `/admin/kickuser`

Natychmiast unieważnia wszystkie sesje wskazanego użytkownika.

Ciało:

```json
{
  "id": 2
}
```

Odpowiedź — `200 OK`:

```json
{
  "message": "User sessions revoked",
  "id": 2
}
```

## 5. Administracja grupami

Nazwy grup są tworzone i zwracane z prefiksem systemowym `smb_group_`. Endpointy `grpadd`, `grpmod` i `grpdel` również przyjmują prostą nazwę bez prefiksu.

### POST `/admin/grpadd`

Tworzy grupę systemową.

Ciało:

```json
{
  "name": "dokumenty"
}
```

Odpowiedź — `201 Created`:

```json
{
  "name": "smb_group_dokumenty"
}
```

### GET `/admin/getgroups`

Zwraca wszystkie grupy używane przez NAS zaczynające się od `smb_group_`.

Odpowiedź:

```json
{
  "groups": [
    {
      "name": "smb_group_dokumenty",
      "users": ["jan", "anna"]
    }
  ]
}
```

### POST `/admin/grpdel`

Usuwa grupę systemową.

Ciało:

```json
{
  "name": "dokumenty"
}
```

Odpowiedź — `200 OK`:

```json
{
  "message": "Group deleted",
  "name": "smb_group_dokumenty"
}
```

### POST `/admin/grpmod`

Dodaje i usuwa członków grupy.

Ciało:

```json
{
  "name": "dokumenty",
  "addUsers": ["jan", "anna"],
  "removeUsers": ["marek"]
}
```

Odpowiedź:

```json
{
  "message": "Group modified",
  "name": "smb_group_dokumenty"
}
```

## 6. Administracja share

### POST `/admin/shareadd`

Tworzy katalog share i wpis w konfiguracji Samba.

Ciało:

```json
{
  "name": "Dokumenty",
  "directory": "Dokumenty",
  "config": {
    "valid users": "@smb_group_dokumenty",
    "read only": "no",
    "write list": "@smb_group_dokumenty"
  }
}
```

Pola:

- `name` — nazwa sekcji share, wymagana,
- `directory` — nazwa katalogu; opcjonalna, domyślnie nazwa share,
- `config` — opcjonalny słownik opcji Samba.

Odpowiedź — `201 Created`:

```json
{
  "message": "Share created",
  "name": "Dokumenty"
}
```

### POST `/admin/sharemod`

Zmienia konfigurację istniejącego share.

Ciało:

```json
{
  "name": "Dokumenty",
  "config": {
    "valid users": "@smb_group_dokumenty",
    "read list": "jan",
    "write list": "anna"
  }
}
```

Odpowiedź:

```json
{
  "message": "Share modified",
  "name": "Dokumenty"
}
```

### POST `/admin/sharedel`

Usuwa wpis share z konfiguracji Samba i katalog z dysku.

Ciało:

```json
{
  "name": "Dokumenty"
}
```

Odpowiedź:

```json
{
  "message": "Share deleted",
  "name": "Dokumenty"
}
```

Operacja jest nieodwracalna i usuwa zawartość katalogu share.

### GET `/admin/getallshares`

Zwraca wszystkie share i ich pełną konfigurację wraz z polami przydatnymi frontendowi.

Odpowiedź:

```json
{
  "shares": {
    "Dokumenty": {
      "config": {
        "path": "/srv/nas/Dokumenty",
        "valid users": "@smb_group_dokumenty",
        "read only": "no"
      },
      "validUsers": "@smb_group_dokumenty",
      "invalidUsers": "",
      "readUsers": "",
      "writeUsers": "@smb_group_dokumenty",
      "adminUsers": ""
    }
  }
}
```

## 7. Konfiguracja Samba

### GET `/admin/getsmbconf`

Zwraca sparsowaną konfigurację `smb.conf` jako słownik.

Odpowiedź ma dwustronną strukturę sekcji, np.:

```json
{
  "global": {
    "workgroup": "WORKGROUP"
  },
  "Dokumenty": {
    "path": "/srv/nas/Dokumenty",
    "read only": "no"
  }
}
```

### POST `/admin/modsmbconf`

Wprowadza zmiany do parsowanej konfiguracji Samba.

Ciało jest częściową mapą konfiguracji:

```json
{
  "global": {
    "workgroup": "NAS"
  },
  "Dokumenty": {
    "read only": "yes"
  }
}
```

Odpowiedź:

```json
{
  "message": "Samba configuration modified"
}
```

Po zapisaniu backend próbuje przeładować konfigurację Samba i unieważnia pozostałe sesje użytkowników.

## 8. Zasady bezpieczeństwa ścieżek

Endpointy storage oczekują ścieżki względnej wobec katalogu share:

- prawidłowo: `folder/plik.txt`,
- nieprawidłowo: `/folder/plik.txt`, `../plik.txt`, `share/../../plik.txt`.

Backend sprawdza rozdzielczość ścieżki i blokuje wyjście poza katalog główny danego share.
