# Prompt 1: Explaining a concept

**Goal:** Understand a technical idea well enough to explain it to someone else.

## 1. ❌ Original prompt (before)

```
Explain REST APIs.
```

**Problems:** No audience, no length, no format. The answer could be a one-liner or a textbook chapter.

## 2. ✅ Improved prompt (after)

```
You are a patient tutor. Explain what a REST API is to a second-year
computer science student who knows basic Python but has never built a web
service.

Include:
1. A real-world analogy (for example, a restaurant).
2. The four main HTTP methods (GET, POST, PUT, DELETE) with one example each.
3. A tiny FastAPI example of fewer than 15 lines.

Keep it under 300 words and end with two practice questions.
```

## 3. 📤 Output from the original prompt

<details>
<summary>Show the full output</summary>

````markdown
REST stands for Representational State Transfer. It is an architectural style for designing networked applications, usually built on top of HTTP. A REST API is a way for one program (a client) to talk to another (a server) over the web using standard HTTP methods and URLs.

**Core idea:** everything the API exposes is a *resource* (a user, an order, a product, a photo). Each resource has a URL, and you act on it with standard HTTP verbs.

**Common HTTP methods:**

| Method | Purpose | Example |
|---|---|---|
| `GET` | Read a resource or list | `GET /users/42` |
| `POST` | Create a new resource | `POST /users` with a JSON body |
| `PUT` | Replace a resource entirely | `PUT /users/42` |
| `PATCH` | Update part of a resource | `PATCH /users/42` with `{"email": "..."}` |
| `DELETE` | Remove a resource | `DELETE /users/42` |

**Example exchange:**

```http
GET /users/42 HTTP/1.1
Host: api.example.com
Accept: application/json
```

```json
HTTP/1.1 200 OK
Content-Type: application/json

{
  "id": 42,
  "name": "Ada Lovelace",
  "email": "ada@example.com"
}
```

**Key principles of REST:**

1. **Client-server separation:** the client and server evolve independently.
2. **Statelessness:** each request carries all the information the server needs. The server does not remember previous requests.
3. **Uniform interface:** resources are identified by URIs, and manipulated through standard methods and representations (usually JSON).
4. **Cacheability:** responses can be marked cacheable to improve performance.
5. **Layered system:** clients need not know whether they are talking directly to the server or to an intermediary such as a load balancer or gateway.

**Status codes** tell the client what happened. Common ones include `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, and `500 Internal Server Error`.

**Why it's popular:** it is simple, works with any language that can send HTTP requests, and is easy to test with tools like `curl` or Postman. Most web and mobile apps, and many third-party services (Stripe, GitHub, Twitter/X), expose REST APIs.

**REST vs. alternatives:** GraphQL lets the client request exactly the fields it needs from one endpoint. gRPC is a faster binary protocol often used between internal services. REST remains the default for most public-facing APIs.
````

</details>

## 4. 📤 Output from the improved prompt

<details>
<summary>Show the full output</summary>

````markdown
A **REST API** is a set of rules that lets one program request data or actions from another over the web, using standard HTTP requests.

**Restaurant analogy:** You sit at a table and read the menu. You never walk into the kitchen. You give your order to the waiter, who carries it to the kitchen and brings back your food. The menu lists what you can ask for, and the kitchen's internals stay hidden. In this analogy, you are the client, the waiter is the API, and the kitchen is the server.

**The four main HTTP methods**, each acting on a resource such as `/dishes`:

- **GET** reads data. `GET /dishes/1` returns dish 1 and changes nothing.
- **POST** creates something new. `POST /dishes` with `{"name": "Vada"}` adds a dish.
- **PUT** replaces an existing item. `PUT /dishes/1` with `{"name": "Masala Dosa"}` updates dish 1.
- **DELETE** removes an item. `DELETE /dishes/1` removes dish 1.

**A tiny FastAPI server:**

```python
from fastapi import FastAPI

app = FastAPI()
menu = {1: "Dosa", 2: "Idli"}

@app.get("/dishes/{dish_id}")
def read_dish(dish_id: int):
    return {"dish": menu.get(dish_id, "Not found")}
```

Save this as `main.py`, run `uvicorn main:app --reload`, and open `http://127.0.0.1:8000/dishes/1` in your browser.

**Practice questions**

1. A restaurant wants to change the price of an existing dish. Should it use POST or PUT, and why?
2. How would you add a route to the example that handles `DELETE /dishes/{dish_id}`?
````

</details>

## 5. 🔍 Comparison

| Point | Original prompt | Improved prompt |
|---|---|---|
| Audience | General reader; uses terms such as *cacheability* and *layered system* | Second-year student; plain language |
| Analogy | None | Restaurant analogy |
| HTTP methods | Five, in a table, including PATCH | The four requested, each with an example |
| Code | Raw HTTP and JSON only | Runnable-style FastAPI example (GET route only) |
| Practice questions | None | Two |

## 6. 📊 Quality score

| Criterion (1 to 5) | Original | Improved |
|---|---|---|
| Relevance to the goal | 4 | 5 |
| Completeness | 2 | 4 |
| Correctness (checked) | 5 | 5 |
| Fit for the audience and context | 2 | 5 |
| Format and usability | 3 | 5 |
| **Total (out of 25)** | **16** | **24** |

## 7. 💡 Why the improved prompt works better

The role and audience set the depth, the numbered list made the analogy, four methods and FastAPI code appear, and the word limit removed material a beginner does not need yet.

| Improvement | Effect |
|---|---|
| Role ("patient tutor") | Sets tone and depth |
| Audience stated | Avoids jargon overload |
| Numbered requirements | Makes the output predictable |
| Length limit | Keeps the answer focused |
| Practice questions | Turns reading into learning |

## 🔁 How to reuse it

Replace "REST API" and the audience with any topic you are learning.

---

*Outputs were generated on 24 December 2026 with Claude Haiku, each prompt in a separate fresh session, and are reproduced unedited. Scores are an AI-assisted assessment using the rubric above. See [how this was tested](README.md).*
