(() => {
  // supabase/functions/_shared/applyTopics.ts
  var TOPICS = [
    { key: "@current_ctc", label: "Current salary (CTC per year)", hint: "Write 0 if this is your first job", match: /\bcurrent (annual )?(ctc|salary|compensation|package)\b|\bcctc\b/ },
    { key: "@expected_ctc", label: "Expected salary (CTC per year)", hint: "For example: 6 LPA", match: /\bexpected (annual )?(ctc|salary|compensation|package|stipend)\b|\bectc\b|\bsalary expectations?\b/ },
    { key: "@notice_period", label: "Notice period", options: ["Immediate", "15 days", "30 days", "60 days", "90 days"], match: /\bnotice period\b/ },
    // Only the bare question. "Willing to relocate to Pune?" names a place the user did not.
    { key: "@relocate", label: "Willing to relocate?", options: ["Yes", "No"], match: /\brelocat\w*( if required| if needed| anywhere in india)?$/ },
    { key: "@india_work", label: "Allowed to work in India?", options: ["Yes", "No"], match: /\b(authori[sz]ed|eligible|legally allowed|permitted) to work in india$/ },
    { key: "@sponsorship", label: "Need visa sponsorship to work in India?", options: ["No", "Yes"], match: /\bsponsorship\b.*\bindia\b|\bindia\b.*\bsponsorship\b/ },
    { key: "@cgpa", label: "Degree CGPA", hint: "For example: 8.2", match: /^(b ?tech |b ?e |degree |ug |graduation |undergraduate )?c?gpa( out of 10)?$/ },
    { key: "@backlogs", label: "Active backlogs", hint: "Write 0 if none", match: /^(number of )?(active |current )?(backlogs?|arrears?)$/ },
    { key: "@gender", label: "Gender", options: ["Male", "Female", "Prefer not to say"], match: /^(gender|sex)$/ },
    { key: "@disability", label: "Do you have a disability?", options: ["No", "Yes", "Prefer not to say"], match: /^(disability|disability status|pwd)$/ },
    { key: "@hear_about", label: "How did you hear about the job?", hint: "For example: PrimoBoost AI", match: /^how did you (hear|learn) about (us|this (job|role|position|opening))$/ }
  ];
  var SOMEONE_ELSE = /father|mother|parent|guardian|spouse|husband|wife|refer|emergency/;
  function topicAnswer(key, saved) {
    if (key.split(" ").length > 12 || SOMEONE_ELSE.test(key)) return "";
    const hits = TOPICS.filter((topic) => topic.match.test(key));
    return hits.length === 1 ? (saved[hits[0].key] || "").trim() : "";
  }

  // supabase/functions/_shared/applyForm.ts
  function scoreFor(key, score = "") {
    const value = Number.parseFloat(score);
    if (!score || Number.isNaN(value)) return "";
    if (/percent|%/.test(key)) return value > 10 ? score : "";
    if (/c?gpa|out of 10/.test(key)) return value <= 10 ? score : "";
    return score;
  }
  var answerKey = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 120);
  var USER_ONLY = new RegExp([
    // Who they are.
    "gender|pronoun|\\bsex|birth|\\bdob\\b|\\bage\\b|race|ethnic|national|religio|caste|categor|reservation|marital|disab|\\bpwb?d\\b|veteran|serviceman",
    // Their family and their documents.
    "father|mother|parent|guardian|spouse|husband|wife|relative|\\bpan\\b|aadha?ar|passport|\\bssn\\b|licen[cs]e",
    // Their money.
    "salary|\\bctc\\b|\\blpa\\b|stipend|package|compensation",
    // When they can start, and what they will agree to.
    "notice|serving|immediate|how soon|\\bjoin|available|availability|start date|relocat|willing|comfortable|open to|ready to|shift|bond|commut|travel|work from|\\bwfo\\b|hybrid|on.?site|remote",
    // Facts a resume does not hold.
    "backlog|arrear|\\bgap\\b|laptop|wheeler|vehicle|\\bbike\\b|applied|previously|worked (here|at|for|with us)",
    // Legal statements and consent.
    "visa|sponsor|authori[sz]|citizen|consent|agree|declar|criminal|convict|arrest|felony|background|drug",
    "hear about|source"
  ].join("|"), "i");
  var NOT_THE_APPLICANT = /father|mother|parent|guardian|spouse|husband|wife|emergency|refer|manager|supervisor|recruiter|alternate|secondary|preferred|desired|home|native|permanent/;
  function profileAnswer(label, profile) {
    const key = answerKey(label);
    if (key.split(" ").length > 6 || NOT_THE_APPLICANT.test(key)) return "";
    const [first, ...rest] = profile.fullName.trim().split(/\s+/);
    if (/first name|given name/.test(key)) return first;
    if (/last name|surname|family name/.test(key)) return rest.join(" ");
    if (/\bname\b/.test(key) && !/company|employer|school|university|college|refer/.test(key)) return profile.fullName.trim();
    if (/e ?mail/.test(key)) return profile.email;
    if (/phone|mobile|contact (number|no)\b/.test(key)) return profile.phone;
    if (/linkedin/.test(key)) return profile.linkedin;
    if (/github/.test(key)) return profile.github;
    if (/\b(city|location)\b/.test(key)) return profile.location;
    if (/c?gpa|percent|marks|score|grade/.test(key) && !/m ?tech|master|post ?grad|\bpg\b|if applicable/.test(key)) {
      if (/\b(12th|xii|hsc|intermediate|senior secondary|higher secondary|puc)\b/.test(key)) return scoreFor(key, profile.twelfthScore);
      if (/\b(10th|ssc|sslc|matric\w*|class x|secondary)\b/.test(key)) return scoreFor(key, profile.tenthScore);
      if (/\b(b ?tech|b ?e|bachelor\w*|degree|graduation|ug|undergrad\w*|college|cgpa)\b/.test(key)) return scoreFor(key, profile.degreeScore);
    }
    if (/speciali[sz]ation|branch|stream|major|discipline/.test(key) && !/m ?tech|master|12th|intermediate/.test(key)) return profile.specialization || "";
    if (/(graduat\w*|passing|pass ?out) year|year of (graduation|passing)/.test(key)) return profile.graduationYear || "";
    if (/college|university|institute/.test(key)) return profile.college || "";
    if (/degree|qualification/.test(key)) return profile.degree || "";
    if (/\bskills\b/.test(key)) return profile.skills || "";
    if (/^(current )?(company|employer)( name)?$/.test(key)) return profile.company || "";
    if (/^(current |job )?title$/.test(key)) return profile.title || "";
    const date = key.match(/^(start|end) date (month|year)$/);
    if (date) return profile[`${date[1]}${date[2] === "month" ? "Month" : "Year"}`] || "";
    if (/^(total )?years of experience$|^(total )?experience in years$/.test(key)) return profile.yearsExperience || "";
    if (/career stage|candidate type|experience level/.test(key)) return profile.careerStage || "";
    if (/^country( of residence)?$/.test(key)) return profile.country || "";
    return "";
  }
  function pickOption(options, answer) {
    const wanted = answerKey(answer);
    if (!wanted) return "";
    const words = new RegExp(`(^| )${wanted.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}( |$)`);
    return options.find((option) => answerKey(option) === wanted) ?? options.find((option) => words.test(answerKey(option))) ?? options.find((option) => answerKey(option).includes(wanted)) ?? "";
  }
  function planFill(fields, profile, saved) {
    const fills = [];
    const missing = [];
    for (const field of fields) {
      const key = answerKey(field.label);
      if (field.type === "file" || !key || field.filled) continue;
      let value = saved[key] || profileAnswer(field.label, profile) || topicAnswer(key, saved) || "";
      if (field.type === "checks") value = value.split("|").map((part) => pickOption(field.options, part)).filter(Boolean).join(" | ");
      else if (value && field.options.length) value = pickOption(field.options, value);
      if (field.type === "checkbox" && !/^(yes|true|on)$/i.test(value)) value = "";
      if (value && field.dialCode) {
        const digits = value.replace(/\D/g, "");
        const code = field.dialCode.replace(/\D/g, "");
        value = digits.startsWith(code) && digits.length > 10 ? digits.slice(code.length) : digits;
      }
      if (value) fills.push({ id: field.id, type: field.type, label: field.label, value });
      else if (field.required && !missing.some((question) => question.key === key)) {
        missing.push({ key, label: field.label, type: field.type, options: field.options });
      }
    }
    const country = fills.find((fill2) => /country/i.test(fill2.label))?.value || "";
    const dial = country.match(/\+(\d{1,4})/)?.[1] || (/^india$/i.test(country.trim()) ? "91" : void 0);
    if (dial) {
      for (const fill2 of fills) {
        const digits = fill2.value.replace(/\D/g, "");
        if (/phone|mobile/i.test(fill2.label) && digits.startsWith(dial) && digits.length > 10) fill2.value = digits.slice(dial.length);
      }
    }
    return { fills, missing };
  }
  function fieldShape() {
    const skip = ["hidden", "submit", "button", "reset", "image", "search", "password"];
    const parts = [];
    for (const el of document.querySelectorAll("input, textarea, select")) {
      const kind = el.type || el.tagName.toLowerCase();
      if (skip.includes(kind) || el.disabled || el.getAttribute("aria-hidden") === "true") continue;
      if (kind !== "file" && !el.getClientRects().length) continue;
      parts.push(`${kind}:${el.id || el.name || el.placeholder || ""}`);
    }
    return { count: parts.length, shape: parts.join("|").slice(0, 4e3) };
  }
  function scanForm() {
    const worthScanning = (element) => [...element.querySelectorAll("input, select, textarea")].filter((el) => !["hidden", "submit", "button", "reset", "image", "search", "password"].includes(el.type)).length;
    const biggest = [...document.forms].sort((a, b) => worthScanning(b) - worthScanning(a))[0];
    const root = biggest && worthScanning(biggest) >= 2 ? biggest : document.body;
    const clean = (text) => String(text || "").replace(/[*✱]/g, "").replace(/\s+/g, " ").replace(/\s*(single line text|long answer text|single choice|multiple choice|multi.?choice|file upload|net promoter score|date input)\.\s*$/i, "").trim();
    const starred = (text) => /[*✱]/.test(String(text || ""));
    const firstLine = (el) => String(el?.innerText || "").trim().split("\n")[0];
    const namedBy = (el) => String(el?.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.innerText).filter(Boolean).join(" ");
    const choiceShown = (el) => {
      const box = el.closest('[class*="control" i]') || el.closest('[role="combobox"]');
      const shown = clean(box?.innerText).replace(/[^\p{L}\p{N} ]/gu, "").trim();
      return Boolean(shown) && shown !== clean(el.placeholder).replace(/[^\p{L}\p{N} ]/gu, "").trim() && !/^(select|choose|search|please select)\b/i.test(shown);
    };
    const labelOf = (el) => {
      const named = namedBy(el);
      const wrapper = el.closest('[role="combobox"]');
      let label = named || el.labels?.[0]?.innerText || el.getAttribute("aria-label") || wrapper?.getAttribute("aria-label") || "";
      const own = el.tagName === "SELECT" ? [...el.options].map((option) => clean(option.text)) : [];
      for (let node = el, depth = 0; !label && node && depth < 4; node = node.parentElement, depth++) {
        for (let prev = node.previousElementSibling; prev; prev = prev.previousElementSibling) {
          if (prev.matches("input, select, textarea") || prev.querySelector("input, select, textarea")) break;
          const line2 = clean(prev.innerText);
          if (/[a-z].*[a-z]/i.test(line2) && line2.length < 200 && !own.includes(line2)) {
            label = prev.innerText;
            break;
          }
        }
      }
      for (let box = el.parentElement, depth = 0; !label && box && depth < 4; box = box.parentElement, depth++) {
        const line2 = clean(firstLine(box));
        if (/[a-z].*[a-z]/i.test(line2) && !own.includes(line2)) label = firstLine(box);
      }
      return label || el.placeholder || el.name || "";
    };
    const fields = [];
    const groups = /* @__PURE__ */ new Map();
    for (const el of root.querySelectorAll('input, textarea, select, button[aria-haspopup="listbox"]')) {
      const kind = el.tagName === "BUTTON" ? "combobox" : el.tagName !== "INPUT" ? el.tagName.toLowerCase() : el.closest('[role="combobox"]') ? "combobox" : el.type;
      if (["hidden", "submit", "button", "reset", "image", "search", "password"].includes(kind) || el.disabled) continue;
      if (el.getAttribute("aria-hidden") === "true") continue;
      if (kind !== "file" && !el.getClientRects().length) continue;
      const grouped = kind === "radio" || kind === "checkbox" && el.name && root.querySelectorAll(`input[type=checkbox][name="${CSS.escape(el.name)}"]`).length > 1;
      if (grouped) {
        let group = groups.get(`${kind} ${el.name}`);
        if (!group) {
          group = { id: fields.length, label: "", type: kind === "radio" ? "radio" : "checks", required: false, answered: false, options: [], first: el };
          groups.set(`${kind} ${el.name}`, group);
          fields.push(group);
        }
        group.options.push(clean(el.labels?.[0]?.innerText || el.value));
        group.answered = group.answered || el.checked === true;
        group.required = group.required || el.required || el.getAttribute("aria-required") === "true";
        el.setAttribute("data-pb-field", String(group.id));
        continue;
      }
      const label = labelOf(el);
      el.setAttribute("data-pb-field", String(fields.length));
      fields.push({
        id: fields.length,
        label: clean(label),
        type: ["date", "textarea", "select", "checkbox", "combobox", "file"].includes(kind) ? kind : "text",
        dialCode: (String(el.parentElement?.innerText || "").trim().match(/^\+\d{1,4}$/) || [])[0],
        // A list button shows its current choice as its text; a placeholder means none yet.
        filled: el.tagName === "BUTTON" && !/^(select( one)?|choose( one)?|please select|-+)?$/i.test(clean(el.innerText)),
        required: el.required || el.getAttribute("aria-required") === "true" || starred(label),
        // Whether this field already holds something. Some forms mark nothing
        // required and only say what is missing once Submit has been pressed, so
        // after a refusal the blank fields are the ones worth asking about.
        answered: kind === "checkbox" ? el.checked === true : Boolean(clean(el.value)) || kind === "combobox" && choiceShown(el),
        options: kind === "select" ? [...el.options].filter((option) => option.value).map((option) => clean(option.text)) : []
      });
    }
    for (const group of groups.values()) {
      let box = group.first.parentElement;
      while (box && box !== document.body && (!clean(firstLine(box)) || group.options.includes(clean(firstLine(box))))) box = box.parentElement;
      const heading = namedBy(group.first.closest('[role="radiogroup"], [role="group"]')) || firstLine(box);
      group.label = clean(heading);
      group.required = group.required || starred(heading);
      delete group.first;
    }
    return fields;
  }
  function fillForm({ fills, resume }) {
    const key = (text) => String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
    for (const fill2 of fills) {
      const matches = [...document.querySelectorAll(`[data-pb-field="${fill2.id}"]`)];
      const el = matches[0];
      if (!el) continue;
      if (fill2.type === "radio") {
        matches.find((radio) => key(radio.labels?.[0]?.innerText || radio.value) === key(fill2.value))?.click();
      } else if (fill2.type === "checks") {
        const wanted = fill2.value.split("|").map(key);
        for (const box of matches) {
          if (!box.checked && wanted.includes(key(box.labels?.[0]?.innerText || box.value))) box.click();
        }
      } else if (fill2.type === "checkbox") {
        if (!el.checked) el.click();
      } else if (fill2.type === "select") {
        const option = [...el.options].find((candidate) => key(candidate.text) === key(fill2.value));
        if (option) {
          el.value = option.value;
          fire(el, "change");
        }
      } else if (fill2.type !== "combobox") {
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, fill2.value);
        fire(el, "input");
        fire(el, "change");
      }
    }
    if (!resume) return { resumeAttached: true };
    const inputs = [...document.querySelectorAll("input[type=file]")];
    const input = inputs.find((candidate) => /resume|cv/i.test(`${candidate.id} ${candidate.name} ${candidate.labels?.[0]?.innerText || ""}`)) || inputs[0];
    if (!input) return { resumeAttached: false };
    const bytes = Uint8Array.from(atob(resume.base64), (char) => char.charCodeAt(0));
    const transfer = new DataTransfer();
    transfer.items.add(new File([bytes], resume.name, { type: "application/pdf" }));
    input.files = transfer.files;
    fire(input, "input");
    fire(input, "change");
    return { resumeAttached: input.files.length === 1 };
  }
  function pickOpenOption({ id, value }) {
    const key = (text) => String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const el = document.querySelector(`[data-pb-field="${id}"]`);
    const list2 = document.getElementById(el?.getAttribute("aria-controls") || el?.closest('[role="combobox"]')?.getAttribute("aria-controls") || "") || [...document.querySelectorAll('[role="listbox"]')].filter((box) => box.getClientRects().length > 0).pop();
    const option = list2 && [...list2.querySelectorAll('[role="option"]')].find((candidate) => key(candidate.innerText) === key(value));
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) {
      option?.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
    }
    option?.click();
    return Boolean(option);
  }
  function clickField(id) {
    document.querySelector(`[data-pb-field="${id}"]`)?.click();
    return true;
  }

  // extension/src/box.ts
  var STYLE = `
  :host { all: initial; }
  div.box { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 300px; box-sizing: border-box;
    padding: 14px 16px; border-radius: 12px; background: #fff; color: #1f2937; box-shadow: 0 8px 28px rgba(0,0,0,.25);
    font: 14px/1.45 system-ui, sans-serif; }
  h1 { margin: 0 0 6px; font-size: 14px; font-weight: 700; color: #0f766e; }
  p { margin: 0 0 8px; }
  ul { margin: 0 0 8px; padding-left: 18px; }
  button, a.button { display: inline-block; border: 0; border-radius: 8px; padding: 8px 12px; background: #0f766e; color: #fff;
    font: 600 14px system-ui, sans-serif; text-decoration: none; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }
`;
  async function preparedApplication() {
    for (let attempt = 0; attempt < 4; attempt++) {
      const prepared = await chrome.runtime.sendMessage({ type: "prepared" });
      if (prepared) return prepared;
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    return null;
  }
  var current = null;
  function show(build) {
    current?.remove();
    const host = document.createElement("primoboost-helper");
    const root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = STYLE;
    const box = document.createElement("div");
    box.className = "box";
    const title = document.createElement("h1");
    title.textContent = "PrimoBoost";
    box.append(title);
    build(box);
    root.append(style, box);
    document.documentElement.append(host);
    current = host;
  }
  var line = (box, text) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    box.append(paragraph);
  };
  var list = (box, items, max = 6) => {
    const ul = document.createElement("ul");
    for (const text of items.slice(0, max)) {
      const li = document.createElement("li");
      li.textContent = text;
      ul.append(li);
    }
    box.append(ul);
    if (items.length > max) line(box, `and ${items.length - max} more.`);
  };
  var resumeLink = (box, url) => {
    if (!url) return;
    const download = document.createElement("a");
    download.className = "button";
    download.href = url;
    download.target = "_blank";
    download.rel = "noopener noreferrer";
    download.textContent = "Download resume";
    box.append(download);
  };

  // extension/src/apply.ts
  var wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  var AMBER = "3px solid #f59e0b";
  var captcha = () => [...document.querySelectorAll("iframe")].find((frame) => /recaptcha|hcaptcha|turnstile|challenges\.cloudflare/i.test(frame.src) && frame.getClientRects().length > 0) || null;
  async function resumeFile(url) {
    if (!url) return null;
    try {
      const response = await fetch(url);
      if (!response.ok) return null;
      const bytes = new Uint8Array(await response.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { name: "Resume.pdf", base64: btoa(binary) };
    } catch {
      return null;
    }
  }
  async function fill(prepared) {
    const fields = scanForm();
    const { fills, missing } = planFill(fields, prepared.profile, prepared.saved || {});
    const resume = await resumeFile(prepared.resumeUrl);
    const { resumeAttached } = fillForm({ fills, resume });
    const leftIds = /* @__PURE__ */ new Set();
    for (const item of fills.filter((f) => f.type === "combobox")) {
      clickField(item.id);
      await wait(400);
      if (!pickOpenOption({ id: item.id, value: item.value })) {
        leftIds.add(item.id);
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }
      await wait(150);
    }
    const missingKeys = new Set(missing.map((question) => question.key));
    for (const field of fields) if (missingKeys.has(answerKey(field.label))) leftIds.add(field.id);
    const left = fields.filter((field) => leftIds.has(field.id));
    for (const field of left) {
      document.querySelectorAll(`[data-pb-field="${field.id}"]`).forEach((el) => {
        el.style.outline = AMBER;
      });
    }
    const filled = fills.filter((f) => !leftIds.has(f.id)).length;
    const check = captcha();
    if (check) {
      check.style.outline = AMBER;
      check.scrollIntoView({ block: "center", behavior: "smooth" });
    } else if (left[0]) {
      document.querySelector(`[data-pb-field="${left[0].id}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    show((box) => {
      line(box, `Filled ${filled} answer${filled === 1 ? "" : "s"}.`);
      if (left.length) {
        line(box, "Left for you (outlined in amber):");
        list(box, left.map((field) => field.label || "Unnamed field"));
      }
      if (resume && resumeAttached) line(box, "Your tailored resume is attached.");
      else {
        line(box, "Attach your tailored resume yourself:");
        resumeLink(box, prepared.resumeUrl);
      }
      line(box, check ? `Tick "I'm not a robot" (outlined), check your answers, then press Submit yourself.` : "Check every answer, then press Submit yourself.");
    });
  }
  async function start() {
    const prepared = await preparedApplication();
    if (!prepared) return;
    let jobHost = "";
    try {
      jobHost = new URL(prepared.url || "").hostname;
    } catch {
    }
    if (jobHost && window === window.top && jobHost !== location.hostname) return;
    for (let i = 0; i < 40 && fieldShape().count < 2; i++) await wait(500);
    if (fieldShape().count < 2) return;
    show((box) => {
      line(box, `Fill this application for ${prepared.role} at ${prepared.company}?`);
      const button = document.createElement("button");
      button.textContent = "Fill with PrimoBoost";
      button.addEventListener("click", () => {
        button.disabled = true;
        button.textContent = "Filling...";
        fill(prepared).catch(() => show((b) => line(b, "Could not fill this form. Please fill it yourself; your resume is ready on PrimoBoost.")));
      });
      box.append(button);
    });
  }
  start();
})();
