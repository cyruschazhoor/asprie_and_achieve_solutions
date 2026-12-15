# Aspire & Achieve Solutions: going live

This guide takes you from the zip file to a live website with a working contact form. No coding or software install is needed. Everything is done in a web browser.

You will set up three free services, in this order:

| # | Service | What it does | Time |
|---|---|---|---|
| 1 | **Google Sheets + Apps Script** | Saves each form submission to a Sheet and emails the client | 10 min |
| 2 | **GitHub** | Stores the website files | 10 min |
| 3 | **Netlify** | Puts the website online, and updates it automatically whenever the files on GitHub change | 5 min |

We do Google first because it gives you a link that the website needs.

**What happens when a visitor submits the form:**
- Their first name, last name, contact number, email and message are added as a new row in the Google Sheet, with a **Status** dropdown (New, Contacted, Booked, Closed) for tracking follow-ups.
- A branded **"New enquiry"** email goes to **jennifer.rodrigues96@gmail.com**, with one-tap **Reply**, **Call** and **WhatsApp** buttons. Replying to that email goes straight to the visitor.
- The visitor gets a branded **"Thank you for contacting us"** confirmation email. This can be switched off.

Previews of both emails are in `email-previews/`.

### What's in the zip

| File | What it is |
|---|---|
| `index.html` | The website |
| `privacy.html` | The Privacy Notice (linked from the contact form and footer) |
| `assets/logo.png` | The logo |
| `google-apps-script/Code.gs` | The script that saves to the Sheet and sends the emails |
| `email-previews/` | Pictures of the notification and confirmation emails |
| `SETUP-GUIDE.md` | This guide |

**Before you start:** unzip `aspire-achieve-website.zip` (on Windows, right-click it and choose **Extract All**; on Mac, double-click it). Keep that folder handy.

---

## Part 1: Google (contact form storage + email)

Do this part while signed in to the Google account that should own the enquiries, ideally **jennifer.rodrigues96@gmail.com**. Whoever owns the Sheet sends the notification emails.

### 1.1 Create the Google Sheet

1. Go to <https://sheets.google.com> and click **Blank spreadsheet**.
2. Click "Untitled spreadsheet" at the top left and rename it, for example **Aspire & Achieve – Website Enquiries**.

### 1.2 Add the script

1. In the Sheet's menu, click **Extensions → Apps Script**. A new tab opens.
2. At the top left, rename the project (click "Untitled project") to **Website Contact Form**.
3. You will see a file called `Code.gs` with a few lines of code. Select all of it and delete it.
4. Open `google-apps-script/Code.gs` from the unzipped folder in Notepad (Windows) or TextEdit (Mac). Copy everything and paste it into the Apps Script editor.
5. Optional: the **SETTINGS** section at the top controls the emails:
   - `NOTIFY_EMAIL`: who gets notified. For more than one person, separate addresses with commas inside the quotes, e.g. `'a@gmail.com, b@gmail.com'`.
   - `SEND_AUTO_REPLY`: `true` sends visitors a confirmation email; change to `false` to turn it off.
   - `BUSINESS`: the name, phone, address and signature shown in the emails.
   - `website` and `logoUrl`: leave empty for now. After Part 3 you'll fill these in so the emails show the real logo (see "Adding the logo to the emails" below).
6. Click the **Save** icon (floppy disk).

### 1.3 Run setup once

This creates the column headers, gives the script permission, and sends a test email.

1. In the toolbar, there is a dropdown that lists functions. Choose **setup**.
2. Click **Run**.
3. A box says "Authorization required". Click **Review permissions** and choose the Google account.
4. You may see "Google hasn't verified this app". This is normal for your own scripts. Click **Advanced**, then **Go to Website Contact Form (unsafe)**, then **Allow**.
5. Wait for "Execution completed" at the bottom.
6. Check two things:
   - The Sheet now has a tab called **Enquiries** with headers (Timestamp, First Name, Last Name, Contact Number, Email, Message, Page, Status, Consent).
   - Two sample emails arrived at the notification address: a "New enquiry" notification and the visitor's "Thank you" confirmation (both for a test enquiry from "Priya Sharma (TEST)"). Check Spam if you don't see them, and mark them **Not spam**.

### 1.4 Publish the script as a web app

1. At the top right, click **Deploy → New deployment**.
2. Next to "Select type", click the **gear icon** and choose **Web app**.
3. Fill in:
   - **Description:** Website contact form
   - **Execute as:** **Me (your email)**
   - **Who has access:** **Anyone**
     (Visitors need this to submit the form. They can't see or open the Sheet.)
4. Click **Deploy**. If asked to authorize again, repeat step 1.3.3–4.
5. Copy the **Web app URL**. It looks like `https://script.google.com/macros/s/AKfycb.../exec`.
6. Paste it somewhere safe (a note or email to yourself). You need it in Part 2.

Optional check: paste that URL into a new browser tab. You should see a short message saying the endpoint is running.

---

## Part 2: GitHub (store the website files)

### 2.1 Create a GitHub account

1. Go to <https://github.com/signup> and create a free account (skip this if you already have one).
2. Verify your email address when GitHub asks.

### 2.2 Create a repository (a project folder)

1. Once signed in, click the **+** at the top right and choose **New repository**.
2. **Repository name:** `aspire-achieve-website`
3. Choose **Private** (Netlify can still publish it) or **Public**. Either works.
4. Leave everything else as it is and click **Create repository**.

### 2.3 Upload the website files

1. On the new, empty repository page, click the link **uploading an existing file**.
2. Open the unzipped folder on your computer. Select **`index.html`**, **`privacy.html`**, the **`assets`** folder, the **`google-apps-script`** folder and **`SETUP-GUIDE.md`**, and drag them all into the browser window.
   - Drag the folders themselves, not just the files inside, so `logo.png` stays inside `assets`. (If your browser won't take folders, use Chrome or Edge.)
3. Wait until all files are listed, then scroll down and click **Commit changes**.
4. You should now see `index.html`, `privacy.html`, `assets`, `google-apps-script` and `SETUP-GUIDE.md` in the repository.

### 2.4 Connect the contact form

1. In the repository, click **`index.html`**.
2. Click the **pencil icon** (Edit this file) at the top right of the file.
3. Press **Ctrl+F** (Windows) or **Cmd+F** (Mac) and search for `PASTE_YOUR_WEB_APP_URL_HERE`. You will find this line near the bottom:

   ```js
   const FORM_ENDPOINT = "PASTE_YOUR_WEB_APP_URL_HERE";
   ```

4. Replace only `PASTE_YOUR_WEB_APP_URL_HERE` with the Web app URL from step 1.4. Keep the quotation marks and the semicolon:

   ```js
   const FORM_ENDPOINT = "https://script.google.com/macros/s/AKfycb.../exec";
   ```

5. Click **Commit changes…**, then **Commit changes** again in the box that appears.

---

## Part 3: Netlify (put the website online)

### 3.1 Create a Netlify account

1. Go to <https://app.netlify.com/signup>.
2. Choose **Sign up with GitHub**. This links the two accounts and saves a step later. Click **Authorize** when GitHub asks.

### 3.2 Publish the site from GitHub

1. In Netlify, click **Add new project** (older screens say **Add new site**), then **Import an existing project**.
2. Choose **GitHub**.
3. If you don't see your repository, click **Configure Netlify on GitHub**, choose your account, select **Only select repositories → aspire-achieve-website**, and click **Install** (or **Save**). You'll be returned to Netlify.
4. Click **aspire-achieve-website**.
5. On the settings screen:
   - **Branch to deploy:** `main`
   - **Build command:** leave **empty**
   - **Publish directory:** leave **empty** (or type `.`)
6. Click **Deploy**. After about 30 seconds the status shows **Published**.
7. Netlify gives the site a random address like `https://lucky-otter-12ab34.netlify.app`. Click it to see the live site.

### 3.3 Give it a nicer address (optional)

- **Free Netlify name:** go to **Project configuration → General → Change project name**, and type e.g. `aspire-achieve`. The address becomes `https://aspire-achieve.netlify.app` if the name is free.
- **Your own domain** (e.g. `aspireachieve.in`): buy one from any domain seller, then in Netlify open **Domain management → Add a domain** and follow the steps. Netlify adds free HTTPS (the padlock) automatically.

---

## Part 4: Test everything

1. Open the live website and go to the **Contact** section.
2. Fill in the form with your own details and click **Send message**. You should see "Thank you! Your message has been sent."
3. Within a few seconds:
   - A new row appears in the **Enquiries** tab of the Google Sheet.
   - A notification email arrives at the notification address.

If both happened, you're done.

---

## Adding the logo to the emails (after the site is live)

Emails can't use files from your computer, so the logo has to come from the live website.

1. In Apps Script, find the `BUSINESS` settings at the top and fill in your live address, for example:
   ```js
   website:  'https://aspire-achieve.netlify.app',
   logoUrl:  'https://aspire-achieve.netlify.app/assets/logo.png',
   ```
2. Click **Save**, then publish the change as described in "Changing the Google script" below.

Until then, the emails show a green "A" badge in place of the logo.

---

## Making changes later

**Changing website text, prices or contact details:**
1. On GitHub, open `index.html`, click the pencil icon, make the change and click **Commit changes**.
2. Netlify notices and republishes the site by itself within about a minute. Nothing to do in Netlify.
   - Service names, descriptions and prices are in a list near the bottom of `index.html` that starts with `const SERVICES = [`.

**Changing the Google script** (e.g. a new notification email):
1. Edit the code in Apps Script and click **Save**.
2. Click **Deploy → Manage deployments**, click the **pencil icon**, set **Version** to **New version**, and click **Deploy**.
3. This keeps the same Web app URL, so the website doesn't need changing. (Don't use "New deployment" for updates: that creates a new URL.)

---

## Troubleshooting

| Problem | What to check |
|---|---|
| Form says "The form isn't connected yet" | The URL wasn't pasted into `index.html` (step 2.4), or the quotation marks were removed. |
| Form says "Thank you" but no row in the Sheet | In step 1.4, "Who has access" must be **Anyone**. Fix it under **Deploy → Manage deployments → pencil**. Also check **Executions** in the Apps Script left sidebar for errors. |
| Visitor didn't get the confirmation email | Check `SEND_AUTO_REPLY` is `true`, and ask them to check Spam or Promotions. |
| Row appears but no email | Check Spam. Check `NOTIFY_EMAIL` at the top of the script. Free Gmail accounts can send about 100 script emails per day. |
| Logo doesn't show on the live site | The `assets` folder wasn't uploaded as a folder. On GitHub, check that `assets/logo.png` exists. |
| Privacy Notice link shows "Page not found" | `privacy.html` wasn't uploaded. Add it at the top level of the repository, next to `index.html`. |
| Netlify shows "Page not found" | `index.html` must be at the top level of the repository, not inside another folder. |

## Privacy and DPDP Act compliance

The site follows the basics of India's Digital Personal Data Protection Act, 2023:

- **Privacy Notice** at `privacy.html`, linked from the form and the footer. It lists what is collected, why, how long it is kept, who to contact, and how to complain to the Data Protection Board. If anything in it changes (for example, how long enquiries are kept), edit the page, update its "Last updated" date, and change `CONSENT_VERSION` in `index.html` to match.
- **Consent checkbox** on the contact form. It is not ticked in advance and the form can't be sent without it. The Apps Script refuses submissions without consent and records `Yes (privacy-notice-…)` in the **Consent** column, so each enquiry shows what the visitor agreed to.
- **Withdrawing consent / deleting data**: visitors email `jennifer.rodrigues96@gmail.com` with the subject "Data request" (linked in the footer, the form and the auto-reply).

What the client needs to do to keep this true:

1. **Answer data requests.** When a "Data request" email arrives, confirm it comes from the same email as the enquiry, then do what is asked (delete the row in the Sheet and the related emails, correct details, or send a summary of what is held). Reply within 90 days at most; sooner is better.
2. **Delete old enquiries.** Once a month, delete rows (and the matching notification emails) for people who didn't become clients and haven't been in touch for 12 months. This is the period promised in the Privacy Notice.
3. **Keep the Gmail account secure** with 2-Step Verification, and don't share the Sheet more widely than needed.

**Updating the Apps Script after this change:** publish the website change first, then paste the new `Code.gs` over the old one in Apps Script, save, and use **Deploy → Manage deployments → pencil → Version: New version → Deploy**. The web app URL stays the same. The new script adds the **Consent** header to the Sheet by itself. Optionally set `privacyUrl` in `BUSINESS` to the live `privacy.html` address so the auto-reply links to it.

Other notes:

- The Google Sheet is private to the account that created it. Share it only with people who should see client enquiries (Share button, top right of the Sheet).
- Visitors can't see the Sheet or other people's submissions.
- If the GitHub repository is **Public**, anyone can see the website files. That's fine because they contain nothing secret, but enquiries are never stored there.
