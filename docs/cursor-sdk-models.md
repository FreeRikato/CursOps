# Models

```typescript
const models = await Cursor.models.list();
for (const model of models) {
  console.log(model.id, model.displayName);
}
```

Default: `composer-2` (specialized coding model, frontier-level at lower cost)
