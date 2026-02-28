# 🍃 How to Get Your MongoDB URI (Connection String)

This guide walks you through finding your `MONGODB_URI` connection string from **MongoDB Atlas** (the hosted cloud service) step by step.

---

## Prerequisites

- A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account (free tier available)
- A cluster already created, or follow **Step 1** to create one

---

## Step 1 — Log in to MongoDB Atlas

1. Open your browser and go to: **https://cloud.mongodb.com**
2. Sign in with your MongoDB Atlas credentials.

---

## Step 2 — Select Your Project & Cluster

1. After logging in, you will land on the **Atlas Dashboard**.
2. If you have multiple projects, select the correct one from the **project dropdown** in the top-left corner.
3. Under the **Database** section in the left sidebar, click **Clusters** (or **Database Deployments**).
4. You will see a list of your clusters (e.g. `Cluster0`).

---

## Step 3 — Click "Connect"

1. Find the cluster you want to connect to.
2. Click the **Connect** button next to that cluster.

   > If you don't have a cluster yet, click **Create** → **Free (M0)** to create a free-tier cluster.

---

## Step 4 — Set Up Access (if not already done)

A dialog will appear with two setup steps:

### 4a — Add a Database User
1. Click **Add a Database User** (or use an existing user).
2. Enter a **Username** and **Password** — store these safely, you will need them in your URI.
3. Click **Create Database User**.

### 4b — Add Your IP Address
1. Click **Add My Current IP Address** to allow connections from your machine.
2. Click **Add Entry**.

> ⚠️ **Avoid using `0.0.0.0/0` (allow access from anywhere).** This exposes your database to the entire internet and should be avoided in any environment — development or production — especially when the database contains real or sensitive data. Instead, add only the specific IP address(es) of the machines that need access, or use a VPN and whitelist the VPN's IP range.

---

## Step 5 — Choose a Connection Method

After completing access setup, you will be asked to choose how to connect:

| Option | When to use |
|--------|-------------|
| **Connect your application** | ✅ Use this — gives you the URI string |
| MongoDB Shell | Command-line access |
| MongoDB Compass | GUI desktop client |

Click **Connect your application**.

---

## Step 6 — Copy Your Connection String (MONGODB_URI)

1. In the **Driver** dropdown, select **Node.js**.
2. In the **Version** dropdown, select the version your project uses (e.g. `5.5 or later`).
3. You will see a connection string that looks like this:

   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
   ```

4. Click the **Copy** button to copy it to your clipboard.

---

## Step 7 — Replace the Placeholders

The copied string has two placeholders you must replace with your actual credentials:

| Placeholder | Replace with |
|-------------|--------------|
| `<username>` | The database username you created in Step 4a |
| `<password>` | The database password you created in Step 4a |

**Example — before:**
```
mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
```

**Example — after:**
```
mongodb+srv://myuser:Tr@d3St@ck!Secure9@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
```

> 💡 Use a strong password that mixes uppercase, lowercase, numbers, and special characters (e.g. `Tr@d3St@ck!Secure9`). Remember to URL-encode any special characters as shown in the note below.

> ⚠️ If your password contains special characters (e.g. `@`, `#`, `$`), you must **URL-encode** them.  
> For example, `p@ss#word` becomes `p%40ss%23word`.

---

## Step 8 — Add the Database Name (optional but recommended)

To connect to a specific database, add the database name between the host and the query string:

```
mongodb+srv://myuser:Tr%40d3St%40ck%21Secure9@cluster0.abcde.mongodb.net/my_database_name?retryWrites=true&w=majority
```

Replace `my_database_name` with your actual database name. Note: special characters in the password are URL-encoded here (e.g. `@` → `%40`, `!` → `%21`).

---

## Step 9 — Add to Your Environment File

**Never hard-code the URI in your source code.** Instead, store it in your `.env` file:

```env
MONGODB_URI=mongodb+srv://myuser:Tr%40d3St%40ck%21Secure9@cluster0.abcde.mongodb.net/my_database_name?retryWrites=true&w=majority
```

Then load it in your application:

```js
// Node.js / Express
require('dotenv').config();
const uri = process.env.MONGODB_URI;
```

> Make sure `.env` is listed in your `.gitignore` so it is never committed to source control.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| **Authentication failed** | Double-check username and password in the URI. Ensure the user exists in Atlas → Database Access. |
| **Connection timed out** | Your IP address may not be whitelisted. Go to Atlas → Network Access and add your IP. |
| **URI not working with special characters** | URL-encode special characters in your password (e.g. `@` → `%40`). |
| **Cannot find database** | Confirm the database name in the URI matches the one in Atlas → Browse Collections. |

---

## Quick Reference

```
mongodb+srv://<username>:<password>@<cluster-host>/<database>?retryWrites=true&w=majority
│              │           │          │               │
│              │           │          │               └─ Database name (optional)
│              │           │          └─ Cluster hostname (from Atlas)
│              │           └─ Password (from Database Access)
│              └─ Username (from Database Access)
└─ Protocol (mongodb+srv for Atlas)
```

---

## Where to Find Each Value in Atlas

| Value | Location in Atlas |
|-------|------------------|
| Cluster hostname | **Database Deployments** → click cluster → **Connect** |
| Username | **Security** → **Database Access** |
| Password | Set during user creation (not recoverable — reset if forgotten) |
| Database name | **Browse Collections** or create one via your app |
| IP whitelist | **Security** → **Network Access** |
