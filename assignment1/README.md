# Assignment 1 | Electronics retail (15 marks)

Student ID 075100. November 2026. Original synthetic data, shareable for coursework. No actual retailer or personal data.

## Data and model
A deterministic pseudo-random generator (32-bit LCG, seed 75100, multiplier 1664525, increment 1013904223) selected a product from five, online/store channel, calendar day 1–30, quantity 1–4, discount of INR 0/100/200 and approximately 20% return probability. 96 base orders plus five intentionally invalid rows were created. One status and one quantity were altered to test correction. Exact records are in raw.json.

products (1) → (many) sales, via sales.productId = products._id. An order embeds its sale line to preserve quantity and historical price; product name/category are referenced to avoid repetition. Each document represents one order with one line. The clean storage ID equals saleId.

| Field | Type, units, meaning and valid values |
|---|---|
| products._id | unique string P01–P05 |
| name/category | string; names in reference.json; Audio, Accessories, Peripherals |
| listPrice | positive integer INR |
| saleId / _id | unique string order identifier |
| date | ISO calendar string 1–30 November 2026 |
| productId | existing product ID |
| sale.quantity | integer units 1–4 |
| sale.unitPrice | positive integer INR per unit |
| channel | Online or Store |
| status | sold or returned |

All fields are required. Date strings are consistently ISO formatted and sort chronologically; BSON dates would be preferable for date arithmetic. See reference.json and clean.json for sample documents.

## Cleaning evidence
101 raw → 96 clean. Removed one exact duplicate, one null date, one impossible date (31 November), one negative quantity and one unmatched product. Corrected one status with trim/lowercase and one quantity stored as text. No unknown category remained. All clean rows have unique IDs, valid dates/references and positive prices with quantity 1–4. High quantity four is intentional. verify.py independently recreates every cleaning decision. A conflicting duplicate would require manual review.

## Results
| Category | Sold orders | Units | Revenue INR |
|---|---:|---:|---:|
| Audio | 25 | 57 | 195543 |
| Peripherals | 17 | 52 | 107448 |
| Accessories | 30 | 72 | 103728 |
| Total | 72 | 181 | 406719 |

24 returns excluded. Q1 matches sold orders of at least three units, projects relevant fields and sorts largest quantity first with saleId tie-breaker. Q2 counts by status. Q3 filters sold records, joins product metadata, unwinds one reference per result, groups by category and sums units and quantity × unit price. Q4 groups sold rows by channel and divides revenue by order count. Online generated INR 211604 from 40 orders; Store INR 195115 from 32 orders, or INR 6097.34 per order versus INR 5290.10 online. Q5 checks unmatched references; empty array means no violations. Q6 confirms direct find and count syntax.

Audio earns the greatest revenue, while Accessories sells most units. Consider prioritising Audio stock by revenue and Accessories replenishment by units, subject to margins and inventory. Simulated sales before costs, taxes or shipping cannot establish profitability or actual demand.

## Reproduction
Run python3 verify.py in this folder to reproduce cleaning and independently confirm totals. Existing Atlas database bdma_075100_electronics already contains data. On an empty MongoDB instance connect mongosh securely and run mongosh --file prepare.js, then mongosh --file queries.js from here on the same connection. Exact Atlas results in results.json and basic-results.json; query images in ../screenshots. No credentials committed.

AI disclosure - OpenAI Codex helped generate data, write and execute queries, independently verify results and prepare documentation.
