# dsh-ghg

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness (DSH) के लिए ऑफ़लाइन स्कोप 2 बिजली GHG लेखांकन प्लगइन। बिजली CSV और टेक्स्ट-लेयर PDF को इनजेस्ट करता है, स्थान-आधारित tCO2e उत्सर्जन की गणना करता है, हर पंक्ति को सत्यापित करता है, 12-माह कवरेज जांचता है, और स्थानीय रूप से 3-शीट वर्कपेपर तथा 4-शीट आंशिक ESRS E1 पैक निर्यात करता है।

![dsh-ghg टूल कार्ड](docs/assets/dsh-ghg-tool-card-2026-12-13.png)

## अवलोकन

`dsh-ghg` 13 ऑफ़लाइन टूल (`ghg_*`) पंजीकृत करता है जो सुविधा सीमा आयात, CSV (अधिकतम 50,000 पंक्तियां) और टेक्स्ट-लेयर PDF (`pdfjs-dist`, बिना OCR) इनजेशन, अंतर्निहित सार्वजनिक संदर्भ गुणांक `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) या कस्टम संस्करणित गुणांक के साथ स्थान-आधारित गणना (`kWh × factor_value_kg_per_kwh ÷ 1000`), पंक्ति-दर-पंक्ति पुनर्गणना सत्यापन, 3-शीट `.xlsx` वर्कपेपर, 4-शीट आंशिक ESRS E1 वर्कबुक, वार्षिक मासिक कवरेज जांच और GHG प्रोटोकॉल 15-श्रेणी स्कोप 3 संकलन को कवर करते हैं। वर्तमान में सार्वजनिक सिंथेटिक फ़िक्स्चर के साथ `alpha` चरण में है।

## त्वरित प्रारंभ

1. अपने DSH प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <name> add dsh-ghg
```

2. बंडल किए गए सिंथेटिक क्विकस्टार्ट को बिल्ड और चलाएं (`quickstart ok` अपेक्षित):

```bash
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

3. `ghg_facility_import`, `ghg_ingest` (या `ghg_ingest_pdf`), `ghg_calculate`, और `ghg_verify_row` को कॉल करें, फिर वर्कपेपर या आंशिक ESRS E1 पैक निर्यात करें (नमूना: `samples/quickstart/input/electricity-2026.csv`)।

![dsh-ghg क्विकस्टार्ट आउटपुट](docs/assets/quickstart.png)

## मुख्य क्षमताएं

- **सख्त बिजली गतिविधि इनजेशन**: `ghg_ingest` `date`/`month` + `kwh` हेडर और 50,000 पंक्ति सीमा को सत्यापित करता है, `MWh` और रिक्त/गैर-परिमित मानों को अस्वीकार करता है तथा `evidence_sha256` सहेजता है; `ghg_ingest_pdf` `pdfjs-dist` के जरिए टेक्स्ट लेयर निकालता है।
- **डिफ़ॉल्ट और संस्करणित उत्सर्जन गुणांक**: सार्वजनिक संदर्भ गुणांक `electricity-location-cn-2022-v1` (`0.5703 kgCO2e/kWh`) शामिल है और `ghg_factor_import` व `ghg_match_factor` के माध्यम से कस्टम गुणांक समर्थित हैं।
- **पंक्ति-स्तरीय सत्यापन**: `ghg_verify_row` प्रत्येक पंक्ति की पुनर्गणना करता है, शून्य-अंतर वाली पंक्तियों को `verified` चिह्नित करता है और विसंगतियों पर `E_GHG_RECALC_MISMATCH` देता है।
- **वर्कपेपर और आंशिक ESRS E1 निर्यात**: `ghg_export_workpaper` 3-शीट `.xlsx`, `ghg_export_esrs_pack` 4-शीट आंशिक ESRS E1 वर्कबुक, और `ghg_export_esrs` CSV सारांश बनाता है।
- **कवरेज और स्कोप 3 संकलन**: `ghg_period_coverage` 12-माह कवरेज और छूटे महीनों की रिपोर्ट करता है; `ghg_scope3_summary` 15 श्रेणियों का योग करता है और असामान्य `issues` दिखाता है।

## यह कैसे काम करता है

![dsh-ghg वर्कफ़्लो आरेख](docs/assets/dsh-ghg-flow-v5-light.svg)

स्थिति स्थानीय `ghg` (v1) स्टोरेज डोमेन में 5 तालिकाओं (`facilities`, `activities`, `lines`, `factors`, `scopes`) में सहेजी जाती है। गणना और सत्यापन के बाद `safeExportPath` जांच के तहत `<data root>/exports/` में निर्यात होता है। शून्य नेटवर्क या मॉडल कॉल होते हैं और मूल फ़ाइलें अपरिवर्तित रहती हैं।

## कमांड, टूल और UI

यह प्लगइन 13 `ghg_*` टूल (R0 केवल-पठन, R1 स्थानीय लेखन) पंजीकृत करता है और इसमें कोई कस्टम Web UI या स्लैश कमांड नहीं है:

| टूल | जोखिम स्तर | उद्देश्य |
| --- | --- | --- |
| `ghg_facility_import` | R1 | सुविधा सीमा मेटाडेटा (`id`/`name`/`site`/`region`) आयात करें |
| `ghg_ingest` / `ghg_ingest_pdf` | R1 | बिजली CSV या टेक्स्ट-लेयर PDF (बिना OCR) इनजेस्ट करें |
| `ghg_match_factor` / `ghg_factor_import` | R0 / R1 | सक्रिय ग्रिड गुणांक देखें या संस्करणित कस्टम गुणांक आयात करें |
| `ghg_scope_import` | R1 | आंशिक ESRS पैक के लिए सार्वजनिक/सिंथेटिक Scope 1/3 मान आयात करें |
| `ghg_calculate` / `ghg_verify_row` | R1 | tCO2e पंक्तियों की गणना और सत्यापन (`verified`) करें |
| `ghg_export_workpaper` / `ghg_export_esrs` / `ghg_export_esrs_pack` | R1 | 3-शीट वर्कपेपर, ESRS E1 CSV और 4-शीट आंशिक ESRS E1 पैक निर्यात करें |
| `ghg_period_coverage` / `ghg_scope3_summary` | R0 | 12-माह कवरेज और 15-श्रेणी Scope 3 संकलन जांचें |

पूरी जानकारी के लिए [docs/configuration.md](docs/configuration.md) देखें।

## कॉन्फ़िगरेशन

कोई Schemastery `Config` कुंजी नहीं है; पर्यावरण चर से स्थानीय स्टोरेज रूट सेट करें:

| पर्यावरण चर | डिफ़ॉल्ट | विवरण |
| --- | --- | --- |
| `DSH_GHG_HOME` | `$DSH_HOME/storages/dsh-ghg` | स्थानीय डेटा और `exports/` रूट (दोनों न होने पर `cwd`) |

विस्तृत विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

## सुरक्षा सीमाएं, अनुमतियां और ज्ञात सीमाएं

- **केवल ऑफ़लाइन**: शून्य नेटवर्क अनुरोध, शून्य मॉडल कॉल, शून्य टेलीमेट्री; इनपुट फ़ाइलें केवल-पठन हैं और निर्यात `safeExportPath` से सुरक्षित हैं।
- **सख्त पार्सिंग**: `MWh`, रिक्त या गैर-परिमित संख्याओं पर `E_GHG_UNIT_MISMATCH` और 50,000 से अधिक पंक्तियों पर `E_GHG_BILL_INCOMPLETE` देता है; स्कैन किए गए PDF पर OCR नहीं करता।
- **Alpha और गैर-आश्वासन दायरा**: केवल सार्वजनिक/सिंथेटिक फ़िक्स्चर पर सत्यापित; ESRS E1 केवल Scope 2 को कवर करता है (अनायातित Scope 1/3 को `not in boundary` चिह्नित किया जाता है) और औपचारिक तृतीय-पक्ष आश्वासन का विकल्प नहीं है।

## संगतता

Node `^24.22.3 || >=26.13.1` · DSH `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड के लिए अनुकूलित) · License: Apache-2.0

रनटाइम निर्भरताएं: `fflate`, `pdfjs-dist`, `zod`। होस्ट `tools` और `storageDomain` सेवाएं आवश्यक हैं।

## विस्तार और उन्नत उपयोग

- **बहु-साइट वार्षिक इन्वेंटरी**: प्रत्येक संयंत्र को अद्वितीय `facility_id` (`[A-Za-z0-9._-]`) दें और `ghg_period_coverage` से छूटे महीने जांचें।
- **क्षेत्रीय ग्रिड गुणांक**: `ghg_factor_import` से आधिकारिक क्षेत्रीय गुणांक आयात करें और `ghg_calculate` में `factor_id` दें।

## FAQ

**क्या `ghg_ingest` MWh को अपने आप kWh में बदल देता है?**
नहीं। यह `E_GHG_UNIT_MISMATCH` त्रुटि देता है; पहले मानों को kWh में बदलें।

**क्या यह स्कैन किए गए बिजली बिल PDF पढ़ सकता है?**
नहीं। `ghg_ingest_pdf` केवल टेक्स्ट लेयर निकालता है और इसमें OCR नहीं है; स्कैन किए गए बिलों को पहले `date,kwh` CSV में बदलें।

**क्या निर्यात किया गया ESRS E1 पैक औपचारिक नियामक दाखिला या आश्वासन के लिए तैयार है?**
नहीं। यह सार्वजनिक संदर्भ गुणांकों वाला `alpha` प्री-इन्वेंटरी वर्कपेपर टूल है और मान्यता प्राप्त आश्वासन का विकल्प नहीं है।

## पारिस्थितिकी तंत्र और अंतर-संचालन

`dsh-ghg` PerryLink DSH सुइट का हिस्सा है और `dsh-excel-reconcile`, `dsh-deliverables`, तथा `dsh-audit-log` के साथ काम करता है। पूरी सूची [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run check
```

[Apache-2.0](LICENSE) लाइसेंस के तहत जारी। सामुदायिक प्लगइन, DeepSeek से संबद्ध नहीं।
