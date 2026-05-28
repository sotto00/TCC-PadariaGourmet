# Madame Croissant API - Como usar no Postman

Este guia mostra como testar o backend no Postman.

## 1. Iniciar o backend

No terminal, entre na pasta:

```powershell
cd backend/src
node server.js
```

A API deve ficar ativa em:

```text
http://localhost:3000
```

Para testar se ligou:

```http
GET http://localhost:3000/api/health
```

Resposta esperada:

```json
{
  "ok": true,
  "message": "API Madame Croissant ativa."
}
```

## 2. Cadastrar usuário

No Postman:

```http
POST http://localhost:3000/api/auth/register
```

Em `Headers`, coloque:

```text
Content-Type: application/json
```

Em `Body > raw > JSON`, envie:

```json
{
  "name": "Ana Julia",
  "email": "ana@email.com",
  "phone": "11999999999",
  "password": "123456",
  "confirmPassword": "123456"
}
```

A resposta retorna um `token`. Guarde esse token.

## 3. Fazer login

```http
POST http://localhost:3000/api/auth/login
```

Body:

```json
{
  "email": "ana@email.com",
  "password": "123456"
}
```

Resposta esperada:

```json
{
  "message": "Login realizado com sucesso.",
  "token": "TOKEN_AQUI",
  "user": {
    "id": 1,
    "name": "Ana Julia",
    "email": "ana@email.com",
    "phone": "11999999999"
  }
}
```

## 4. Usar token nas rotas protegidas

Nas próximas rotas, vá em `Authorization` no Postman:

```text
Type: Bearer Token
Token: cole_o_token_aqui
```

Ou adicione no header:

```text
Authorization: Bearer cole_o_token_aqui
```

## 5. Ver usuário logado

```http
GET http://localhost:3000/api/auth/me
```

Precisa do Bearer Token.

## 6. Criar pedido

```http
POST http://localhost:3000/api/orders
```

Precisa do Bearer Token.

Body:

```json
{
  "customer": {
    "name": "Ana Julia",
    "email": "ana@email.com",
    "phone": "11999999999",
    "address": "Rua dos Croissants, 120",
    "zipCode": "01000-000",
    "city": "Sao Paulo"
  },
  "paymentMethod": "pix",
  "items": [
    {
      "name": "Croissant Madame",
      "image": "assets/imagemcroissant.jpg",
      "price": 18.9,
      "quantity": 2
    }
  ]
}
```

Formas de pagamento aceitas:

```text
pix
card
cash
```

## 7. Listar pedidos do usuário

```http
GET http://localhost:3000/api/orders
```

Precisa do Bearer Token.

## 8. Fazer logout

```http
POST http://localhost:3000/api/auth/logout
```

Precisa do Bearer Token.

## Fluxo recomendado no Postman

1. `GET /api/health`
2. `POST /api/auth/register`
3. Copiar o `token`
4. Configurar `Authorization > Bearer Token`
5. `GET /api/auth/me`
6. `POST /api/orders`
7. `GET /api/orders`
8. `POST /api/auth/logout`

## Observações

- Senhas são salvas com hash, não em texto puro.
- Login e pedidos exigem token.
- O pagamento é simulado: PIX, cartão e dinheiro apenas registram a escolha e confirmam o pedido.
- O banco precisa estar ligado antes de iniciar a API.
