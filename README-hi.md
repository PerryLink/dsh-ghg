# dsh-ghg

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | [Español](README-es.md) | [Português](README-pt.md) | हिन्दी

DeepSeek Harness (DSH) के लिए ऑफ़लाइन Scope 2 बिजली GHG लेखांकन प्लगइन। बिजली CSV और टेक्स्ट-लेयर PDF इनजेस्ट करता है, स्थान-आधारित tCO2e उत्सर्जन की गणना करता है, प्रत्येक पंक्ति को सत्यापित करता है, 12-महीने का कवरेज जांचता है और स्थानीय रूप से 3-शीट वर्कपेपर तथा 4-शीट आंशिक ESRS E1 पैक निर्यात करता है।

![dsh-ghg tool card](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## अवलोकन

`dsh-ghg` 13 ऑफ़लाइन टूल (`ghg_*`) पंजीकृत करता है जो सुविधा सीमा आयात, CSV (50,000 पंक्तियों तक) और टेक्स्ट-लेयर PDF (`pdfjs-dist`, बिना OCR) इनजेशन, अंतर्निहित सार्वजनिक संदर्भ कारक `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) या कस्टम संस्करणित कारकों से स्थान-आधारित उत्सर्जन गणना (`kWh × factor_value_kg_per_kwh ÷ 1000`), पंक्ति-दर-पंक्ति पुनर्गणना सत्यापन, 3-शीट `.xlsx` वर्कपेपर, 4-शीट आंशिक ESRS E1 वर्कबुक, वार्षिक मासिक कवरेज जांच और GHG Protocol की 15-श्रेणी Scope 3 समेकन को कवर करते हैं। वर्तमान में सार्वजनिक सिंथेटिक फ़िक्स्चर के साथ `alpha` में है।

## त्वरित शुरुआत

1. अपने DSH प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. बंडल की गई सिंथेटिक क्विकस्टार्ट जांच बिल्ड करें और चलाएँ (`quickstart ok` अपेक्षित):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. `ghg_facility_import`, `ghg_ingest` (या `ghg_ingest_pdf`), `ghg_calculate` और `ghg_verify_row` कॉल करें, फिर अपना वर्कपेपर या आंशिक ESRS E1 पैक निर्यात करें।

![dsh-ghg quickstart output](docs/assets/quickstart.png)

## मुख्य क्षमताएँ

- **सख्त बिजली गतिविधि इनजेशन**: `ghg_ingest` `date`/`month` + `kwh` हेडर, कॉलम चौड़ाई और 50,000-पंक्ति सीमा को मान्य करता है, मूल फ़ाइलों को हैश करते हुए (`evidence_sha256`) `MWh` और रिक्त/गैर-सीमित मानों को अस्वीकार करता है; `ghg_ingest_pdf` `pdfjs-dist` के माध्यम से टेक्स्ट-लेयर पंक्तियाँ निकालता है।
- **डिफ़ॉल्ट और संस्करणित उत्सर्जन कारक**: सार्वजनिक संदर्भ कारक `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) के साथ आता है और `ghg_factor_import` तथा `ghg_match_factor` के माध्यम से कस्टम कारकों का समर्थन करता है।
- **पंक्ति-स्तरीय सत्यापन**: `ghg_verify_row` प्रत्येक पंक्ति की उसके संग्रहीत कारक के विरुद्ध पुनर्गणना करता है, शून्य-अंतर पंक्तियों को `verified` बनाता है और विसंगतियों को `E_GHG_RECALC_MISMATCH` से चिह्नित करता है।
- **वर्कपेपर और आंशिक ESRS E1 निर्यात**: `ghg_export_workpaper` 3-शीट `.xlsx` (Facilities / Activities / Emissions) आउटपुट करता है; `ghg_export_esrs_pack` 4-शीट आंशिक ESRS E1 वर्कबुक बनाता है; `ghg_export_esrs` CSV सारांश आउटपुट करता है।
- **कवरेज और Scope 3 समेकन**: `ghg_period_coverage` 12-महीने का कवरेज और छूटे महीने रिपोर्ट करता है; `ghg_scope3_summary` 15 GHG Protocol श्रेणियों को एकत्रित करता है और सीमा से बाहर या नकारात्मक `issues` को उजागर करता है।

## यह कैसे काम करता है

![dsh-ghg workflow diagram](docs/assets/dsh-ghg-flow-v5-light.svg)

स्थिति स्थानीय `ghg` (v1) स्टोरेज डोमेन में 5 तालिकाओं (`facilities`, `activities`, `lines`, `factors`, `scopes`) में सहेजी जाती है। इनजेस्ट की गई गतिविधियों को tCO2e में परिवर्तित किया जाता है, पंक्ति-दर-पंक्ति सत्यापित किया जाता है और `safeExportPath` त्रि-स्तरीय सुरक्षा के तहत `<data root>/exports/` में निर्यात किया जाता है। कोई नेटवर्क या मॉडल कॉल नहीं होता और मूल फ़ाइलें अछूती रहती हैं।

## कमांड, टूल और UI

यह प्लगइन 13 `ghg_*` टूल (R0 केवल-पठन, R1 स्थानीय लेखन) पंजीकृत करता है और कोई कस्टम Web UI या स्लैश कमांड नहीं जोड़ता:

| टूल | जोखिम स्तर | उद्देश्य |
| --- | --- | --- |
| `ghg_facility_import` | R1 | सुविधा सीमा मेटाडेटा (`id`/`name`/`site`/`region`) आयात करता है |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | बिजली CSV या टेक्स्ट-लेयर PDF (बिना OCR) इनजेस्ट करता है |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | सक्रिय ग्रिड कारक खोजता है या संस्करणित कस्टम कारक आयात करता है |
| `ghg_scope_import` | R1 | आंशिक ESRS पैक के लिए सार्वजनिक/सिंथेटिक Scope 1/3 आंकड़े आयात करता है |
| `ghg_calculate` / `ghg_verify_row` | R1 | tCO2e पंक्तियों की गणना करता है और प्रत्येक पंक्ति को सत्यापित (`verified`) करता है |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | 3-शीट वर्कपेपर, ESRS E1 CSV और 4-शीट आंशिक ESRS E1 पैक निर्यात करता है |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | 12-महीने का कवरेज जांचता है और 15-श्रेणी Scope 3 डेटा समेकित करता है |

पूर्ण टूल विवरण, स्टोरेज तालिकाओं और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

कोई Schemastery `Config` कुंजी परिभाषित नहीं है; पर्यावरण चर के माध्यम से स्थानीय भंडारण रूट कॉन्फ़िगर करें:

| पर्यावरण चर | डिफ़ॉल्ट | विवरण |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | स्थानीय डेटा और `exports/` रूट (दोनों सेट न होने पर `cwd` का उपयोग) |

पैरामीटर, तालिकाओं और त्रुटि कोड के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **केवल ऑफ़लाइन**: शून्य नेटवर्क अनुरोध, शून्य मॉडल कॉल, शून्य टेलीमेट्री; इनपुट CSV/JSON/PDF फ़ाइलें केवल-पठन रहती हैं और निर्यात `safeExportPath` (`E_GHG_PATH_INVALID` / `E_GHG_PATH_NOT_ALLOWED`) द्वारा सुरक्षित हैं।
- **सख्त पार्सिंग**: `MWh`, रिक्त मान, गैर-सीमित संख्याएँ (`E_GHG_UNIT_MISMATCH`), गलत कॉलम या >50,000 पंक्तियाँ (`E_GHG_BILL_INCOMPLETE`) अस्वीकार करता है; `ghg_ingest_pdf` स्कैन किए गए PDF पर OCR नहीं करता।
- **Alpha और गैर-आश्वासन दायरा**: केवल सार्वजनिक/सिंथेटिक फ़िक्स्चर पर सत्यापित; ESRS E1 Scope 2 को कवर करता है (आयात न किए गए Scope 1/3 `not in boundary` चिह्नित) और तृतीय-पक्ष आश्वासन या औपचारिक प्रकटीकरण का स्थान नहीं लेता।

## संगतता

<!-- automd:compat -->
Node >=24.9.0 <25 | DSH >=0.4.0-alpha.1 <0.5.0-0 | License: Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **5,610** (2026-10-31 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-ghg); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

रनटाइम निर्भरताएँ: `fflate`, `pdfjs-dist`, `zod`। होस्ट `tools` और `storageDomain` सेवाओं की आवश्यकता है।

## विस्तार और उन्नत उपयोग

- **मल्टी-साइट वार्षिक इन्वेंट्री**: प्रति प्लांट अद्वितीय `facility_id` (`[A-Za-z0-9._-]`) असाइन करें और रिपोर्टिंग वर्ष बंद करने से पहले छूटे महीनों का पता लगाने के लिए `ghg_period_coverage` चलाएँ।
- **क्षेत्रीय ग्रिड कारक**: `ghg_factor_import` से आधिकारिक क्षेत्रीय उत्सर्जन कारक आयात करें और संस्करणित `factor_id` को `ghg_calculate` में पास करें।

## सामान्य प्रश्न

**क्या `ghg_ingest` स्वचालित रूप से MWh को kWh में बदल देता है?**
नहीं। यह इकाइयों का अनुमान लगाने के बजाय स्पष्ट रूप से `E_GHG_UNIT_MISMATCH` के साथ विफल होता है; पहले मात्राओं को सादे kWh मानों में बदलें।

**क्या यह PDF फ़ॉर्मेट में स्कैन किए गए बिजली बिल पढ़ सकता है?**
नहीं। `ghg_ingest_pdf` केवल एम्बेडेड टेक्स्ट लेयर निकालता है और इसमें OCR शामिल नहीं है; स्कैन किए गए बिलों को पहले `date,kwh` CSV में निर्यात या ट्रांसक्राइब करें।

**क्या निर्यात किया गया ESRS E1 पैक औपचारिक आश्वासन या नियामक फ़ाइलिंग के लिए तैयार है?**
नहीं। यह सार्वजनिक संदर्भ कारकों के साथ Scope 2 को कवर करने वाला `alpha` प्री-इन्वेंट्री वर्कपेपर टूल है और मान्यता प्राप्त आश्वासन का विकल्प नहीं है।

## पारिस्थितिकी तंत्र और अंतर-संचालनीयता

`dsh-ghg` PerryLink DSH सूट में Scope 2 कार्बन लेखांकन प्लगइन है, जो `dsh-excel-reconcile`, `dsh-deliverables` और `dsh-audit-log` के साथ जुड़ता है। पूर्ण कैटलॉग [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) लाइसेंस के तहत जारी। सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।

<!-- automd:footer -->
