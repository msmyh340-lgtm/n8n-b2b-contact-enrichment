# B2B Website Contact Enrichment for Google Sheets (n8n + Apify)

**[Use this template on n8n](https://n8n.io/workflows/24767-extract-business-contact-details-from-website-lists-with-apify-and-google-sheets/)**

> Official n8n library version uses two tabs (`Input Websites` and `Contact Extraction Report`) with `HTTP Header Auth` and a `maxTotalChargeUsd` spending cap; this repository hosts the single-tab (`Companies`) variant updated in place by `row_number`.

A free, MIT-licensed **n8n workflow template** (100% built-in n8n nodes — works on n8n Cloud and self-hosted without community plugins) that reads company domains from Google Sheets, extracts **publicly published business contact details from company websites with source URLs** via [Business Website Contact Extractor on Apify](https://apify.com/mod_anaconda/business-website-contact-extractor), and updates matching rows in place by `row_number`.

> **Pricing & Accounts:** This n8n template is **free**. Running the Apify Actor inside the HTTP Request node uses **your own Apify account** at the Actor's published Pay-Per-Event pricing (detailed below).

---

## How the Workflow Works

1. **Read Company Domains (`Google Sheets -> Read`)**: Reads all rows (including each row's `row_number`) from the `Companies` tab.
2. **Batch & Format Domains (`Code`)**: Skips rows that already have `extracted_at`, `primary_email`, `primary_phone`, or `postal_address`, deduplicates URLs/domains by normalized hostname, and chunks remaining domains into batches of up to **100 unique domains** (`BATCH_SIZE = 100`).
3. **Enrich via Apify Contact Extractor (`HTTP Request`)**: Sends one synchronous `POST` request per batch to `https://api.apify.com/v2/acts/mod_anaconda~business-website-contact-extractor/run-sync-get-dataset-items`.
4. **Map Extracted Contacts (`Code`)**: Joins Apify results (regardless of return order) back to every matching sheet row by normalized hostname, preserving any existing non-empty cell values and emitting updates only for matched rows.
5. **Write Enriched Contacts (`Google Sheets -> Update`)**: Updates rows strictly in place by `row_number` — never appends duplicate rows and never touches rows that returned no result.

---

## Batch Run Count & Exact Cost Formula

Because the workflow chunks unenriched unique domains into batches of `100` (to stay well within Apify's 300-second synchronous HTTP timeout):

- **Apify Actor runs per batch:** **1 run** (for up to 100 unique unenriched domains).
- **Apify Actor runs per 1,000 unique unenriched domains:** **10 runs** (`ceil(1,000 / 100) = 10`).

At the Actor's published Pay-Per-Event pricing (`$0.005` per Actor run start at `1024 MB` memory + `$0.0035` per qualifying business record):

```text
Total Apify Cost = ceil(U / 100) * $0.005  +  Q * $0.0035
```

Where `U` = unique unenriched domains submitted, and `Q` = qualifying domains that returned at least one publicly published organizational email, business phone, or physical postal address with source URL provenance.

| Unique Unenriched Domains (`U`) | Apify Actor Runs (`ceil(U / 100)`) | Start Fees (`$0.005 / run`) | Qualifying Records (`Q`) | Record Charges (`$0.0035 / record`) | Total Apify Cost |
| --- | --- | --- | --- | --- | --- |
| 100 | 1 | `$0.005` | 75 | `$0.2625` | **`$0.2675`** |
| 1,000 | 10 | `$0.050` | 740 | `$2.5900` | **`$2.6400`** |
| 1,000 | 10 | `$0.050` | 1,000 | `$3.5000` | **`$3.5500`** |

- Domains that fail, time out, disallow crawling in `robots.txt`, or publish no qualifying organizational contact incur **`$0.00`** in result charges (`Q` only counts qualifying records).

---

## 3-Minute Setup

### 1. Prepare Your Google Sheet
Create a Google Sheet with a tab named **`Companies`** and add these header columns in Row 1:

```text
domain | organization_name | primary_email | all_emails | primary_phone | postal_address | linkedin_url | mx_exists | mail_provider | source_url | extracted_at
```

Add company domains under `domain` (e.g., `apify.com`, `hetzner.com`, `plausible.io`, `buttondown.com`).

### 2. Import `workflow.json` into n8n
1. Open n8n (Cloud or self-hosted).
2. Select **Add Workflow -> Import from File** and upload [`workflow.json`](./workflow.json).
3. In both **Read Company Domains** and **Write Enriched Contacts**, select your Google Sheets OAuth2 credential and replace `YOUR_GOOGLE_SHEET_ID` with your spreadsheet ID.

### 3. Add Your Apify API Token & Execute
1. Copy your Apify API token from **Apify Console -> Settings -> Integrations**.
2. Open **Enrich via Apify Contact Extractor** and replace `YOUR_APIFY_TOKEN` in the `token` query parameter (or switch to Header Auth with `Authorization: Bearer <your-token>`).
3. Click **Execute Workflow** to run manually, or enable the disabled **Daily Schedule Trigger (Optional)** node for recurring runs.

---

## Example Output Columns

| domain | primary_email | primary_phone | postal_address | mx_exists | source_url |
| --- | --- | --- | --- | --- | --- |
| `apify.com` | `support@apify.com` | | Na Příkopě 959/27, Prague, 11000, CZ | `true` | `https://apify.com/contact` |
| `hetzner.com` | `info@hetzner.com` | `+4998315050` | Industriestr. 25, Gunzenhausen, 91710, DE | `true` | `https://www.hetzner.com/` |
| `plausible.io` | `hello@plausible.io` | | Västriku tn 2, Tartu, 50403, EE | `true` | `https://plausible.io/contact` |
| `buttondown.com` | `support@buttondown.com` | | 1210 E. Cary St. #300-7, Richmond, VA 23219, United States | `true` | `https://buttondown.com/legal/privacy` |

---

## Scope & Data Boundaries

- **Organizational Contacts Only:** Extracts publicly published role-based business emails (`info@`, `contact@`, `sales@`, `support@`, `impressum@`, etc.), business phone numbers, physical postal addresses, and official company social profiles. Personal individual emails (`john.doe@`) are excluded.
- **DNS MX Check Only (Not Email Deliverability Verification):** `mx_exists` checks whether the domain publishes DNS `MX` records. It does **not** perform SMTP `RCPT TO` probing or verify individual mailbox deliverability.
- **Compliance & Provenance:** Respects `robots.txt` on every domain and records the exact `source_url` for extracted contact fields.

## License & Links

- Template License: [MIT](./LICENSE)
- Guides & Technical Docs: https://msmyh340-lgtm.github.io/n8n-b2b-contact-enrichment/
- Official n8n Template: https://n8n.io/workflows/24767-extract-business-contact-details-from-website-lists-with-apify-and-google-sheets/
- Apify Actor: https://apify.com/mod_anaconda/business-website-contact-extractor
