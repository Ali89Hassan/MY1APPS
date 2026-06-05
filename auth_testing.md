# Auth-Gated Testing Playbook (Iraqi Generator Platform)

The platform uses Emergent Google OAuth. Session storage: `db.user_sessions` with
`session_token`, `user_id`, `expires_at`. Users live in `db.users` with `user_id` UUID.

## Backend manual session for testing
```bash
mongosh --eval "
use('test_database');
var userId = 'user_qa_' + Date.now();
var sessionToken = 'qa_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'qa.' + Date.now() + '@test.com',
  name: 'QA Tester',
  role: 'admin',
  picture: null,
  created_at: new Date().toISOString()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('SESSION_TOKEN=' + sessionToken);
print('USER_ID=' + userId);
"
```

## Curl examples
```bash
TOK=<SESSION_TOKEN_FROM_ABOVE>
BASE=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d= -f2)
curl -s "$BASE/api/auth/me" -H "Authorization: Bearer $TOK"
curl -s "$BASE/api/dashboard/stats" -H "Authorization: Bearer $TOK"
curl -s -X POST "$BASE/api/dev/seed" -H "Authorization: Bearer $TOK"
```

## Browser flow
```python
await page.context.add_cookies([{
  "name": "session_token", "value": "SESSION_TOKEN", "domain": "<host>",
  "path": "/", "httpOnly": True, "secure": True, "sameSite": "None"
}])
await page.goto(f"https://{host}/dashboard")
```

## Cleanup
```bash
mongosh --eval "use('test_database'); db.users.deleteMany({email: /qa\./}); db.user_sessions.deleteMany({session_token: /qa_session/});"
```
