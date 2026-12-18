# Assignment 2 | Hotel reservations (15 marks)

Student ID 075100. Original synthetic data, shareable for coursework. One hotel, 30 nights in November 2026; no real guest data. Continuing the seed 75100 LCG from Assignment 1, generate six one-night bookings per date (two of each room type), randomly select Direct, OTA or Agent and simulate cancellation with probabilities 10%, 35%, 20% respectively. Fixed inventory 4 Standard, 3 Deluxe, 2 Suite and rates INR 3000, 4700, 7200. Five invalid rows and two correctable variants were added for validation. Exact records in raw.json.

room_types (1) → (many) bookings via roomType = room_types._id. Reference centralises inventory; each booking retains the agreed nightlyRate. Clean _id equals bookingId.

| Field | Type, unit, meaning and allowed values |
|---|---|
| room_types._id / label | string S/D/U, Standard/Deluxe/Suite |
| rooms | positive integer room count (4/3/2) |
| room_types.nightlyRate | positive integer INR per room-night |
| bookingId / _id | unique string booking ID |
| stayDate | ISO calendar string 1–30 November |
| roomType | reference S/D/U |
| channel | Direct, OTA (online travel agency), Agent |
| status | stayed or cancelled |
| nightlyRate | positive integer INR per night |

All fields required. ISO strings permit lexical date filtering. See reference.json and clean.json for samples. Removed one duplicate, null date, 31 November date, negative rate, and orphan roomType. Corrected one status and one rate string. 185 raw → 180 valid, all unique, valid dates/references, allowed statuses and positive rates. No night exceeds capacity (Q4). Highest rate intentional for Suite. Python independently reproduces cleaning.

## Problem 1 - Where to pilot cancellation reduction?
Stakeholder: reservations manager. Decision: choose channel for a reminder/confirmation pilot. Population: 180 finalised November bookings. Metric: cancelled / all bookings × 100 by channel. Status, stayDate and channel answer it. Q1 verifies outcomes; Q2 matches period, groups counts and conditionally counts cancellation, applies volume floor 30 (one outcome changes rate by at most 3.33 points), computes rates and ranks.

| Channel | Bookings | Cancelled | Rate |
|---|---:|---:|---:|
| OTA | 51 | 15 | 29.41% |
| Agent | 59 | 12 | 20.34% |
| Direct | 70 | 14 | 20.00% |

OTA leads by 9.41 percentage points over Direct. Pilot reminders with random assignment to control and treatment; compare cancellation rates and room revenue. The simulation assigned probabilities by channel, so cannot establish effectiveness.

## Problem 2 - Which inventory needs promotion?
Stakeholder: revenue manager. Decision: target offers to underused inventory and review pricing for heavily used room types. Population: November inventory and occupied one-night bookings. Occupancy = stayed room-nights / (room count × 30 nights) × 100. Revenue = sum nightlyRate for stayed bookings. Q3 filters period, groups booking counts and conditional revenue, joins inventory, computes occupancy; Q4 checks nightly room capacity, empty result means no violations.

| Room | Occupied | Available | Occupancy | Revenue INR |
|---|---:|---:|---:|---:|
| Suite | 46 | 60 | 76.67% | 331200 |
| Deluxe | 48 | 90 | 53.33% | 225600 |
| Standard | 45 | 120 | 37.50% | 135000 |

Suite has highest utilisation and revenue. Test a Standard-room promotion on lower-demand dates and track incremental revenue. Avoid uniform discounts. Suite inventory is smaller and the generator caps daily bookings at two per room type. Figures reflect simulation design as well as cancellations. Actual demand, length-of-stay, seasonality, closures, costs and fees are absent.

## Reconciliation
Q1: 41 cancelled + 139 stayed = 180. Channels: 15+12+14 = 41 cancellations. Room types: 46+48+45 = 139 stayed, capacity = 270, overall occupancy 51.48%. Actual room revenue INR 691800. Q5 groups stayed revenue by channel (237000 + 273300 + 181500). Python recomputes from clean.json and checks nightly capacity.

## Reproduction
Run python3 verify.py in this folder. Existing Atlas database bdma_075100_hotel is populated. To reproduce on an empty MongoDB instance, connect mongosh securely and run mongosh --file prepare.js then mongosh --file queries.js from this directory using the same connection. Exact returned results in results.json; query evidence images in ../screenshots. No credentials committed.

AI disclosure - OpenAI Codex helped generate data, write and execute queries, independently verify results and prepare documentation.
