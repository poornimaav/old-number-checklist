// Made-up messages for the "try it" button. No real person, account or code.
"use strict";

function sampleBackup() {
  const day = 864e5, now = Date.now();
  const texts = [
    ["VM-HDFCBK-S", 3, "Rs.450.00 debited from a/c **1234 on 03-12 to VPA shop@bank. Not you? Call the bank."],
    ["AD-HDFCBK-S", 40, "482913 is your OTP to log in to NetBanking. Do not share it with anyone."],
    ["JD-SBIINB-S", 90, "Your OTP for OnlineSBI login is 774120. Do not share it."],
    ["AX-ITDCPC-G", 150, "Your return for PAN XXXXX12X has been processed. Check the e-filing portal."],
    ["JX-EPFOHO-G", 25, "Your EPF passbook balance is updated. Contribution of Rs 1,800 received."],
    ["AD-UIDAIX-G", 200, "OTP for Aadhaar (XX1234) is 603318. Valid for 10 minutes. - UIDAI"],
    ["VK-GOOGLX-S", 12, "G-558210 is your Google verification code."],
    ["VM-LICIND-S", 60, "Premium for policy no 55XXXX21 is due on 05 Jan. Pay on time to keep your cover."],
    ["BP-SWIGGY-S", 6, "123987 is your login code for Swiggy."],
    ["VM-FLPKRT-S", 1100, "Your OTP to sign in to Flipkart is 660142."],
    ["AD-DELHVR-S", 15, "Your parcel is out for delivery. Share OTP 4471 with the courier."],
    ["VK-SMILDC-S", 70, "Your appointment is confirmed for Monday 11 am. See you soon."],
    ["VM-QRTZXB-S", 33, "Use OTP 903311 to verify your mobile number."],
    ["AD-BIGSAL-P", 2, "Flat 60% off this weekend. Shop now!"],
    ["AD-HOMELN-P", 9, "Pre-approved loan up to Rs 5 lakh. Apply now, T&amp;C apply."],
    ["+910000000001", 1, "Are we still on for dinner?"],
  ];
  const rows = texts.map(([from, days, body]) =>
    `<sms address="${from}" date="${now - days * day}" type="1" body="${body}" read="1" sub_id="1" contact_name="(Unknown)" />`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<smses count="${rows.length}">\n${rows.join("\n")}\n</smses>`;
}
