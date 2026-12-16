## 1. Architektura i stos technologiczny

* **Framework:** Next.js (App Router) + React + TypeScript
* **Baza danych:** PostgreSQL (Neon Tech)
* **ORM i połączenie:** Prisma 7 (`@prisma/client` + `@prisma/adapter-pg` + `pg`) oraz konfiguracja w `prisma.config.ts`
* **Autoryzacja edytora:** ciasteczko `HttpOnly` podpisane HMAC-SHA256 (`node:crypto`) — odczyt jest publiczny, natomiast tworzenie, edycja i usuwanie wymaga aktywnej sesji

---

## 2. Struktura kluczowych plików

```text
prompt_vault/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login/route.ts       # Logowanie hasłem -> ustawienie ciasteczka sesyjnego
│   │   │   └── logout/route.ts      # Wylogowanie -> usunięcie ciasteczka sesyjnego
│   │   └── prompts/
│   │       ├── route.ts             # GET (lista) oraz POST (tworzenie)
│   │       └── [id]/route.ts        # GET, PATCH, DELETE dla pojedynczego promptu
│   └── login/page.tsx               # Formularz logowania edytora
├── lib/
│   ├── prisma.ts                    # Singleton PrismaClient z adapterem PrismaPg
│   └── auth.ts                      # Tworzenie i weryfikacja podpisanej sesji
├── prisma/
│   └── schema.prisma                # Modele Category, Tag, Prompt, PromptTag
├── prisma.config.ts                 # Konfiguracja Prisma CLI i źródła danych
└── .env                             # Zmienne środowiskowe (DATABASE_URL, AUTH_*)
```

---

## 3. Uruchomienie projektu lokalnie

### 1. Instalacja zależności
```bash
npm install
```

### 2. Konfiguracja zmiennych środowiskowych
Utwórz plik `.env` w głównym katalogu projektu i uzupełnij go:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/neondb?sslmode=require"
AUTH_PASSWORD="twoje-haslo-do-trybu-edycji"
AUTH_SECRET="dlugi-losowy-klucz-do-podpisu-ciasteczka"
```

### 3. Synchronizacja bazy danych i generowanie klienta Prisma
```bash
npx prisma db push
npx prisma generate
```

### 4. Start serwera deweloperskiego
```bash
npm run dev
```

Aplikacja będzie dostępna pod adresem `http://localhost:3000`.

---

## 4. Model danych (`prisma/schema.prisma`)

Relacje w bazie:
* **`Category` -> `Prompt` (1:N):** każdy prompt należy do jednej kategorii (`categoryId`).
* **`Prompt` <-> `Tag` (N:M przez `PromptTag`):** jawna tabela łącząca z kluczem złożonym `@@id([promptId, tagId])` oraz kaskadowym usuwaniem (`onDelete: Cascade`) przy usunięciu promptu lub tagu.

```prisma
datasource db {
  provider = "postgresql"
}

generator client {
  provider = "prisma-client-js"
}

model Category {
  id      String   @id @default(cuid())
  name    String   @unique
  slug    String   @unique
  prompts Prompt[]
}

model Tag {
  id      String      @id @default(cuid())
  name    String      @unique
  slug    String      @unique
  prompts PromptTag[]
}

model Prompt {
  id           String      @id @default(cuid())
  title        String
  description  String      @db.Text
  systemPrompt String?     @db.Text
  userPrompt   String      @db.Text
  targetModel  String
  createdAt    DateTime    @default(now())
  categoryId   String
  category     Category    @relation(fields: [categoryId], references: [id])
  tags         PromptTag[]
}

model PromptTag {
  promptId String
  tagId    String
  prompt   Prompt @relation(fields: [promptId], references: [id], onDelete: Cascade)
  tag      Tag    @relation(fields: [tagId], references: [id], onDelete: Cascade)

  @@id([promptId, tagId])
}
```

---

## 5. Endpointy API

### Autoryzacja

| Metoda | Ścieżka | Dostęp | Opis |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Publiczny | Weryfikuje `password` z `AUTH_PASSWORD` i ustawia ciasteczko `pv_session` (`HttpOnly`). |
| `POST` | `/api/auth/logout` | Publiczny | Usuwa ciasteczko sesyjne `pv_session`. |

### Prompty

| Metoda | Ścieżka | Dostęp | Opis |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/prompts` | Publiczny | Zwraca listę promptów (posortowaną po `createdAt` malejąco) wraz z `category` oraz `tags` (z zagnieżdżonym `tag`). |
| `POST` | `/api/prompts` | Zalogowany (`401` bez sesji) | Tworzy nowy prompt i opcjonalnie wiąże go z tagami przez `PromptTag`. |
| `GET` | `/api/prompts/[id]` | Publiczny | Zwraca pojedynczy prompt po `id` (`404`, gdy brak rekordu). |
| `PATCH` | `/api/prompts/[id]` | Zalogowany (`401` bez sesji) | Aktualizuje wybrane pola promptu; gdy podano tablicę `tagIds`, podmienia powiązania w `PromptTag`. |
| `DELETE` | `/api/prompts/[id]` | Zalogowany (`401` bez sesji) | Usuwa prompt po `id` (`404`, gdy brak rekordu; powiązania w `PromptTag` usuwają się kaskadowo). |

---

## 6. Przykłady żądań (`POST` i `PATCH`)

### Tworzenie promptu (`POST /api/prompts`)

```json
{
  "title": "Przegląd zapytań SQL",
  "description": "Szuka brakujących indeksów i wolnych złączeń.",
  "systemPrompt": "Jesteś ekspertem PostgreSQL.",
  "userPrompt": "Przeanalizuj to zapytanie:\n\n[SQL]",
  "targetModel": "Claude 3.5 Sonnet",
  "categoryId": "cat_1",
  "tagIds": ["tag_3", "tag_5"]
}
```

### Aktualizacja promptu i tagów (`PATCH /api/prompts/pr_1`)

```json
{
  "title": "Refaktoryzacja komponentu React 19",
  "tagIds": ["tag_2", "tag_3"]
}
```

---

## 7. Najczęstsze problemy i wskazówki

* **Adapter bazy danych w Prisma 7 (`PrismaClientInitializationError`):** konstruktor `PrismaClient` wymaga przekazania `adapter` (`PrismaPg` oparty na `Pool` z `pg`), a konfiguracja CLI znajduje się w `prisma.config.ts`.
* **Łączenie tagów przy jawnym modelu `PromptTag`:** przy tworzeniu lub nadpisywaniu relacji przez model pośredniczący używamy `create` (tworzącego rekordy `PromptTag` powiązane z istniejącym `Tag` po `id`), a nie samego `{ connect: { id } }`.
* **Zwracanie odpowiedzi w Route Handlerach:** każda ścieżka w `try` oraz `catch` musi kończyć się zwróceniem `NextResponse` (np. `200`, `201`, `400`, `401`, `404`, `500`).
* **Synchronizacja schematu i klienta:** po każdej zmianie w `schema.prisma` uruchom `npx prisma db push` oraz `npx prisma generate`.