"""Builds senders.js from the sender list published by Clear SMS (Apache-2.0).

Get the list first:
  https://github.com/itsluminous/ClearSMS -> rules/sender_ids/india_sender_ids.json.gz
Then run:
  python tools/make_senders.py india_sender_ids.json.gz

That list has over 700,000 codes, and some names in it are wrong or belong to resellers.
A code is kept only if its registered name matches one of the well-known companies below
AND the code itself looks like that company's name.
"""
import gzip, json, re, sys
from pathlib import Path

# shown name | group | registered name (whole match) | what the code must contain
COMPANIES = r"""
State Bank of India | money | sbi | SBI
HDFC Bank | money | hdfc bank | HDFC|HDFB
ICICI Bank | money | icici bank | ICI
Axis Bank | money | axis bank | AXIS|AXS
Kotak Mahindra Bank | money | kotak mahindra bank | KOT|KTK|KMB
Punjab National Bank | money | pnb | PNB
Bank of Baroda | money | bank of baroda | BOB|BNKOFB|BARODA
Canara Bank | money | canara bank | CAN|CNR
Union Bank of India | money | union bank( of india)? | UBI|UNION|UNB
Bank of India | money | bank of india | BOI|BKOFI
Indian Bank | money | indian bank | INDB|INDBNK|IDIB
Indian Overseas Bank | money | indian overseas bank | IOB
Central Bank of India | money | central bank of india | CBI|CENT|CBO
UCO Bank | money | uco bank | UCO
Bank of Maharashtra | money | bank of maharashtra | MAH|BOM
IndusInd Bank | money | indusind bank | INDUS|IBL
IDFC FIRST Bank | money | idfc first bank | IDFC
YES Bank | money | yes bank | YES|YBL
Federal Bank | money | federal bank | FED
RBL Bank | money | rbl bank | RBL
IDBI Bank | money | idbi bank | IDBI
AU Small Finance Bank | money | au small finance bank | AU
Bandhan Bank | money | bandhan bank | BAND|BDN|BNDN
South Indian Bank | money | south indian bank | SIB
Karnataka Bank | money | (the )?karnataka bank | KBL|KAR|KTK
Karur Vysya Bank | money | (the )?karur vysya bank | KVB
City Union Bank | money | city union bank | CUB
American Express | money | amex|american express( business)? | AMEX|AMX
SBI Card | money | sbi card | SBI
Airtel Payments Bank | money | airtel (payments )?bank | AIRB|APB
India Post Payments Bank | money | india post payments bank | IPB|IPPB
Paytm | money | paytm payments( bank)? | PAYTM|PYTM|PPB
PhonePe | money | phonepe | PHON|PHP
Google Pay | money | google india digital | GPAY
Amazon Pay | money | amazon pay | AMZ|AMAZ
CRED | money | dreamplug | CRED|DRMP
Bajaj Finserv | money | bajaj finance|bajaj finserv direct | BAJ|BFL|BFD
NPCI | money | npci | NPCI
TransUnion CIBIL | money | transunion cibil | CIB
Zerodha | invest | zerodha broking | ZRO|ZER
Upstox | invest | rksv securities|upstox securities | RKSV|UPS|UPX
HDFC Securities | invest | hdfc securities | HDFC
ICICI Securities | invest | icici securities | ISEC|ICI
Kotak Securities | invest | kotak securities | KOT|KS
CDSL | invest | cdsl|cdsl ventures | CDS|CVL
NSDL | invest | nsdl | NSDL
CAMS (mutual funds) | invest | cams | CAMS
KFintech (mutual funds) | invest | kfin | KFIN
ICICI Prudential Mutual Fund | invest | icici prudential asset management | IPRU
LIC | insurance | life insurance corporation of|lic of | LIC
HDFC Life | insurance | hdfc life insurance | HDFC
ICICI Prudential Life | insurance | icici prudential life insurance | ICI|IPRU
ICICI Lombard | insurance | icici lombard general insurance | ICICI|ILB|ILG
HDFC ERGO | insurance | hdfc ergo (general|health) insurance | HDFC
Star Health Insurance | insurance | star health (and )?allied insurance | STAR
Care Health Insurance | insurance | care health insurance | CARE|RELIHI
Niva Bupa | insurance | niva bupa health insurance | BUP
ACKO | insurance | acko( general| life)?( insurance)? | ACK
Digit Insurance | insurance | go digit general insurance | DIG|GDG
Policybazaar | insurance | policybazaar | PB|POL|BAZ
Income Tax Department | government | directorate of incometax systems | ITD
EPFO (provident fund) | government | employees provident fund organi[sz]ation | EPF
Airtel | phone | airtel | AIRTEL|ARTEL|AIRINF
Jio | phone | jio|jio platforms|reliance jio | JIO
Vi (Vodafone Idea) | phone | vodafone idea|vodafone | VOD|IDEA|VIC|VIN
BSNL | phone | bsnl | BSNL
ACT Fibernet | phone | atria convergence | ACT
Hathway | phone | hathway (digital|cable and datacom) | HATH
Tata Play | phone | tata play | TSKY|TATASY|TPL
Adani Electricity | home | adani electricity mumbai | ADANI|AEML
Tata Power | home | tata power( delhi distribution)? | TATAP|TPDDL|TPD
Indane Gas | home | indane | INDAN|IOC
Amazon | shopping | amazon seller services | AMZ|AMAZ
Flipkart | shopping | flipkart internet | FLIP|FLP|FK
Myntra | shopping | myntra | MYN
Meesho | shopping | fashnear | MEESHO|MESHO
Nykaa | shopping | nykaa( eretail)? | NYK
bigbasket | shopping | supermarket grocery supplied | BB|BIGB
Swiggy | shopping | swiggy | SWI
Zomato | shopping | zomato( media)? | ZOM
Blinkit | shopping | grofers | GRO|BLINK
Reliance Retail (JioMart, AJIO) | shopping | reliance retail | AJIO|JIOMR|JIOMART|RELR
Urban Company | shopping | urbanclap | URB|UCL|UBC
Delhivery | courier | delhivery | DEL
DTDC | courier | dtdc express | DTDC
IRCTC | travel | indian railways irctc | IRCTC
MakeMyTrip | travel | makemytrip | MMT
redBus | travel | redbus | REDB|RDBUS
OYO | travel | oyo hotels and homes | OYO
Rapido | travel | roppen transportation | RAPID
Tata 1mg | health | tata 1mg | MG
Netmeds | health | netmeds marketplace | NETM
Practo | health | practo | PRACT
Apollo | health | apollo( pharmacies| hospitals enterprise| health and lifestyle)? | APOLLO|APLH|APLP
"""

# From the same project's smaller, hand-checked file, rules/brands/brands.json, plus a few
# codes at the end that were clear from public sample messages.
# shown name | group | codes. A code already found above keeps its registered owner.
HAND_CHECKED = """
HDFC Bank | money | HDFCBK HDFCB
Axis Bank | money | AXISB
Kotak Mahindra Bank | money | KOTAKM
Punjab National Bank | money | PNBSMS PNBOTP
Bank of Baroda | money | BOBTXN BOBSMS
Canara Bank | money | CANARA
Union Bank of India | money | UBOI
YES Bank | money | YESBNK
Federal Bank | money | FEDERL
India Post Payments Bank | money | IPBMSG MYIPPB
Citi | money | CITIBK CITI
HSBC | money | HSBCIN HSBCBK
Unity Small Finance Bank | money | UNTYBA
American Express | money | MYAMEX AMEXIN
SBI Card | money | SBICRD MYSBIC
BOBCARD | money | BOBCRD
Paytm | money | IPAYTM PYTMPB
Amazon Pay | money | AMZNPY APAYIN
PayZapp | money | PAYZAP
Pluxee | money | PLUXEE SODEXO
Bajaj Finserv | money | BAJAJO BFLSMS
Poonawalla Fincorp | money | PFINCO
BankBazaar | money | BBANKC BBAZCC BNKBZR
Aditya Birla Capital | money | ABCSER
CERSAI (KYC records) | money | CERSAI
HDFC Mutual Fund | invest | HDFCMF
Canara Robeco Mutual Fund | invest | CRMF CNRBMF
Protean NPS | invest | PTNNPS PTNCRA NPSCRA NPSIVR PROTEA NSDLNP NSDLPN CRANPS
KFintech NPS | invest | KFNCRA
NSE | invest | NSESMS NSETRA
BSE | invest | BSEIND
Income Tax Department | government | INCTAX
Aadhaar (UIDAI) | government | UIDAID AADHAR
DigiLocker | government | DIGLKR LOCKER NADEGL
Airtel | phone | ARTLBB AIRBIL
Jio | phone | JIONET JIOPAY
Vi (Vodafone Idea) | phone | VICARE VODAID
BSNL | phone | BSNLIN
ACT Fibernet | phone | ACTBBD ACTCRP ACTFBN
Google | phone | GOOGLE
Sony LIV | phone | LIVCNF SONYLV
NoBrokerHood | home | NBHOOD NOBRKR
GAIL Gas | home | GAILGS
Amazon | shopping | AMAZON AMZNIN
Flipkart | shopping | FKRTPL
Meesho | shopping | MESHO MEESUP
bigbasket | shopping | BGBSKT BBSKET BBDAIY
Domino's | shopping | DOMINO
Samsung Shop | shopping | SMSNGS SAMSNG
Croma | shopping | ECROMA CROMAX
Vishal Mega Mart | shopping | VISHM
Justdial | shopping | JUSTDL
Delhivery | courier | DLHVRY
Blue Dart | courier | BLDART BLUDRT
Ekart | courier | EKARTL EKTLOG
India Post | courier | INPOST DOPIND INDPST
Shadowfax | courier | SFXDEL SFXREV SFXDLV
XpressBees | courier | XPBEES XBEES
Nimbuspost | courier | NMBPST NIMBUS
IRCTC | travel | IRCTCI IRCTC
Indian Railways | travel | IRSMSA
IndiGo | travel | INDIGO
SpiceJet | travel | SPICEJ
Akasa Air | travel | AKASAA
Air India | travel | AIRIND
Ola | travel | OLACAB OLAMNY
Tata 1mg | health | ONEMGX TATMGD
Narayana Health | health | NCARE
Standard Chartered | money | SCBANK
Aadhaar (UIDAI) | government | ADHAAR
Passport Seva | government | TCSPSK
CoWIN | government | NHPSMS
Vi (Vodafone Idea) | phone | VILOTP VFCARE
"""

def main(path):
    raw = Path(path).read_bytes()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    entries = json.loads(raw)["entries"]
    rows = []
    for line in COMPANIES.strip().splitlines():
        name, group, rest = [p.strip() for p in line.split(" | ", 2)]
        registered, token = [p.strip() for p in rest.split(" | ")]
        rows.append((name, group, re.compile(registered, re.I), re.compile(token)))
    found = {name: set() for name, *_ in rows}
    for code, info in entries.items():
        if not re.fullmatch(r"[A-Z0-9]{3,11}", code):
            continue
        label = re.sub(r"\s+", " ", info["name"]).strip()
        for name, _, registered, token in rows:
            if registered.fullmatch(label) and token.search(code):
                found[name].add(code)
                break
    taken = set().union(*found.values())
    groups = {name: group for name, group, *_ in rows}
    for line in HAND_CHECKED.strip().splitlines():
        name, group, codes = [p.strip() for p in line.split(" | ")]
        assert groups.setdefault(name, group) == group, name
        fresh = set(codes.split()) - taken
        found.setdefault(name, set()).update(fresh)
        taken |= fresh
    out = ["// Made by tools/make_senders.py from the Clear SMS sender list (Apache-2.0). See NOTICE.",
           "// Shown name, group, sender codes.", "const SENDERS = ["]
    for name, group in groups.items():
        if found[name]:
            out.append(f"  [{json.dumps(name)}, {json.dumps(group)}, {json.dumps(' '.join(sorted(found[name])))}],")
    out.append("];\n")
    Path(__file__).parent.parent.joinpath("senders.js").write_text("\n".join(out), encoding="utf-8", newline="\n")
    print(len(groups), "companies,", len(taken), "codes")

if __name__ == "__main__":
    main(sys.argv[1])
