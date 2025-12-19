# 🚀 Quick Reference - Provider Approval System

## 📋 Checklist

- [ ] Run database migration (`add_provider_approval_status.sql`)
- [ ] Restart server
- [ ] Test provider registration
- [ ] Test admin panel pending view
- [ ] Test approve action
- [ ] Test reject action
- [ ] Add authentication to admin endpoints (recommended)

## 🎯 Key Files

| File | Purpose |
|------|---------|
| `supabase/migrations/add_provider_approval_status.sql` | Database migration |
| `server/routes/serviceDelivery.js` | Backend API (lines ~75-180) |
| `src/components/AdminPanel.jsx` | Admin UI (lines ~98-120, ~430-490) |
| `src/components/DeliveryProviderAuth.jsx` | Registration form (lines ~150-160) |

## 🔗 API Endpoints

```
GET  /api/service-delivery/admin/providers/pending
GET  /api/service-delivery/admin/providers/all
POST /api/service-delivery/admin/providers/:id/approve
POST /api/service-delivery/admin/providers/:id/reject
```

## 💾 Database

```sql
-- Check pending providers
SELECT * FROM service_providers WHERE approval_status = 'pending';

-- Manually approve a provider
UPDATE service_providers 
SET approval_status = 'approved', status = 'active' 
WHERE id = 'provider-uuid';
```

## 🎨 UI Locations

1. **Notification Badge:** Admin Panel → Delivery Services tab (top right)
2. **Pending Section:** Admin Panel → Delivery Services tab (top of content)
3. **Registration Message:** After successful provider registration

## 🐛 Common Issues

| Issue | Solution |
|-------|----------|
| No notification badge | Check API call in browser console |
| 404 on admin endpoints | Restart server |
| Migration error | Check if table exists first |
| No pending providers showing | Verify API returns data |

## 📞 Quick Test

```bash
# 1. Start server
cd server && npm start

# 2. In browser:
# - Register new provider at /delivery-provider-auth
# - Login as admin
# - Open Admin Panel → Delivery Services
# - See pending provider
# - Click Approve
# - Provider can now login
```

## 🎓 Documentation

- **Full System Docs:** `DELIVERY_PROVIDER_APPROVAL_SYSTEM.md`
- **Setup Guide:** `APPROVAL_SYSTEM_SETUP.md`
- **Feature Summary:** `FEATURE_SUMMARY.md`
