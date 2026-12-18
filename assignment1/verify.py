import json, re
from pathlib import Path
from collections import Counter
from datetime import date
base=Path(__file__).resolve().parent
read=lambda f:json.loads((base/f).read_text())
raw,refs,clean=map(read,['raw.json','reference.json','clean.json'])
hotel='bookingId' in raw[0]
key,ref,day=('bookingId','roomType','stayDate') if hotel else ('saleId','productId','date')
ids={r['_id'] for r in refs}
seen=set(); records=[]; audit=Counter({k:0 for k in ['duplicate','missing','date','range','orphan','category','typeFixed','statusFixed']})
for original in raw:
    row=json.loads(json.dumps(original))
    if row[key] in seen:
        audit['duplicate']+=1; continue
    seen.add(row[key])
    if row[day] is None:
        audit['missing']+=1; continue
    if not re.fullmatch(r'2026-11-(0[1-9]|[12][0-9]|30)',row[day]):
        audit['date']+=1; continue
    if row[ref] not in ids:
        audit['orphan']+=1; continue
    normalized=row['status'].strip().lower()
    if normalized!=row['status']:
        audit['statusFixed']+=1; row['status']=normalized
    if hotel:
        if isinstance(row['nightlyRate'],str):
            row['nightlyRate']=int(row['nightlyRate']); audit['typeFixed']+=1
        valid=type(row['nightlyRate']) is int and row['nightlyRate']>0
        cat=row['status'] in ['stayed','cancelled'] and row['channel'] in ['Direct','OTA','Agent']
    else:
        s=row['sale']
        if isinstance(s['quantity'],str):
            s['quantity']=int(s['quantity']); audit['typeFixed']+=1
        valid=type(s['quantity']) is int and 1<=s['quantity']<=4 and type(s['unitPrice']) is int and s['unitPrice']>0
        cat=row['status'] in ['sold','returned'] and row['channel'] in ['Online','Store']
    if not valid:
        audit['range']+=1; continue
    if not cat:
        audit['category']+=1; continue
    row['_id']=row[key]; records.append(row)
assert records==clean, 'Recreated cleaned data differs'
assert {**audit,'raw':len(raw),'clean':len(clean)}==read('audit.json')
assert len(clean)==len({r[key] for r in clean})
for r in clean:
    assert date.fromisoformat(r[day]).month==11 and r[ref] in ids
print('PASS - cleaning independently reproduced, no duplicate IDs, invalid dates or missing references')
print(json.dumps({**audit,'raw':len(raw),'clean':len(clean)},indent=2))
results=read('results.json')
if hotel:
    counts=Counter(r['status'] for r in clean)
    assert counts=={r['_id']:r['bookings'] for r in results[0]['output']}
    for v in results[1]['output']:
        rows=[r for r in clean if r['channel']==v['_id']]
        assert (len(rows),sum(r['status']=='cancelled' for r in rows))==(v['bookings'],v['cancelled'])
        assert round(100*v['cancelled']/v['bookings'],2)==v['rate']
    total=0
    for v in results[2]['output']:
        typ=next(r for r in refs if r['label']==v['room'])
        rows=[r for r in clean if r['roomType']==typ['_id']]
        stayed=[r for r in rows if r['status']=='stayed']
        assert (len(rows),len(stayed),sum(r['nightlyRate'] for r in stayed))==(v['bookings'],v['stayed'],v['revenue'])
        assert v['available']==typ['rooms']*30 and round(100*v['stayed']/v['available'],2)==v['occupancy']
        assert max(Counter(r['stayDate'] for r in stayed).values())<=typ['rooms']
        total+=v['revenue']
    assert total==sum(r['nightlyRate'] for r in clean if r['status']=='stayed')==sum(v['revenue'] for v in results[4]['output'])
    assert sum(v['stayed'] for v in results[4]['output'])==counts['stayed']
    print('PASS - booking outcomes, cancellation rates, room inventory and revenue reconciled:',total)
else:
    sold=[r for r in clean if r['status']=='sold']
    assert Counter(r['status'] for r in clean)=={r['_id']:r['orders'] for r in results[1]['output']}
    top=sorted([r for r in sold if r['sale']['quantity']>=3],key=lambda r:(-r['sale']['quantity'],r['saleId']))[:5]
    assert [{k:r[k] for k in ('saleId','productId','sale')} for r in top]==results[0]['output']
    amount=lambda r:r['sale']['quantity']*r['sale']['unitPrice']
    categories={r['_id']:r['category'] for r in refs}
    for v in results[2]['output']:
        rows=[r for r in sold if categories[r['productId']]==v['_id']]
        assert (len(rows),sum(r['sale']['quantity'] for r in rows),sum(map(amount,rows)))==(v['orders'],v['units'],v['revenue'])
    for v in results[3]['output']:
        rows=[r for r in sold if r['channel']==v['_id']]
        assert (len(rows),sum(map(amount,rows)))==(v['orders'],v['revenue'])
    assert sum(map(amount,sold))==sum(v['revenue'] for v in results[2]['output'])==sum(v['revenue'] for v in results[3]['output'])
    print('PASS - order count, category totals and channel revenue reconciled:',sum(map(amount,sold)))
