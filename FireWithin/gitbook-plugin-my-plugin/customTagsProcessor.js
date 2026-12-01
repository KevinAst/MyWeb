const {isArray, isBoolean, isPlainObject, isString, check} = require('./check');

// our plugin configuration (settable by client)
// ... retained via initCustomTags() below
let config = undefined;

// the active GitBook page being processed (for diagnostic purposes)
// ... because everything is synchronous (in our build process)
//     we can retain this context for all to use
let forPage = 'unknown';

// Bible Translation Codes (as defined by YouVersion)
// - this is a duplicate structure, mastered in fwSettings.js (minus the seperator codes - e.g. SEP1)
//   ... c:/dev/MyWeb/FireWithin/js/fwSettings.js
//   * BECAUSE this code is in the build process, I have NOT tried to cross the boundry to the run-time
//   * just PUNT and dupicate it (for now)
const bibleTranslations = {
  NLT:      { code: '116',   desc: 'New Living Translation' },
  ESV:      { code: '59',    desc: 'English Standard Ver 2016' },
  NIV:      { code: '111',   desc: 'New International Ver' },
  CSB:      { code: '1713',  desc: 'Christian Standard Bible' },
  NET:      { code: '107',   desc: 'New English Translation' },
  NASB1995: { code: '100',   desc: 'New American Standard Bible - NASB 1995' },
  BSB:      { code: '3034',  desc: 'Berean Standard Bible' },

  NKJV:     { code: '114',   desc: 'New King James Ver' },
  KJV:      { code: '1',     desc: 'King James Ver' },

  MSG:      { code: '97',    desc: 'The Message' },
  GNT:      { code: '68',    desc: 'Good News Translation' },
  ICB:      { code: '1359',  desc: `International Children's Bible` },

  AMP:      { code: '1588',  desc: 'Amplified Bible' },
  AMPC:     { code: '8',     desc: 'Amplified Bible Classic' },
};
const _bibleTranslations = Object.keys(bibleTranslations); // ex: ['NLT', 'ESV', ...]

// a cross-reference between scriptureCodes (used in the YouVersion Bible App)
const scriptureCrossRef = {
  'gen': { name: 'Genesis',           book: 'Genesis' },
  'exo': { name: 'Exodus',            book: 'Exodus' },
  'lev': { name: 'Leviticus',         book: 'Leviticus' },
  'num': { name: 'Numbers',           book: 'Numbers' },
  'deu': { name: 'Deuteronomy',       book: 'Deuteronomy' },
  'jos': { name: 'Joshua',            book: 'Joshua' },
  'jdg': { name: 'Judges',            book: 'Judges' },
  'rut': { name: 'Ruth',              book: 'Ruth' },
  '1sa': { name: '1 Samuel',          book: '1Samuel' },
  '2sa': { name: '2 Samuel',          book: '2Samuel' },
  '1ki': { name: '1 Kings',           book: '1Kings' },
  '2ki': { name: '2 Kings',           book: '2Kings' },
  '1ch': { name: '1 Chronicles',      book: '1Chronicles' },
  '2ch': { name: '2 Chronicles',      book: '2Chronicles' },
  'ezr': { name: 'Ezra',              book: 'Ezra' },
  'neh': { name: 'Nehemiah',          book: 'Nehemiah' },
  'est': { name: 'Esther',            book: 'Esther' },
  'job': { name: 'Job',               book: 'Job' },
  'psa': { name: 'Psalms',            book: 'Psalms' },
  'pro': { name: 'Proverbs',          book: 'Proverbs' },
  'ecc': { name: 'Ecclesiastes',      book: 'Ecclesiastes' },
  'sng': { name: 'Song of Solomon',   book: 'SongOfSolomon' },
  'isa': { name: 'Isaiah',            book: 'Isaiah' },
  'jer': { name: 'Jeremiah',          book: 'Jeremiah' },
  'lam': { name: 'Lamentations',      book: 'Lamentations' },
  'ezk': { name: 'Ezekiel',           book: 'Ezekiel' },
  'dan': { name: 'Daniel',            book: 'Daniel' },
  'hos': { name: 'Hosea',             book: 'Hosea' },
  'jol': { name: 'Joel',              book: 'Joel' },
  'amo': { name: 'Amos',              book: 'Amos' },
  'oba': { name: 'Obadiah',           book: 'Obadiah' },
  'jon': { name: 'Jonah',             book: 'Jonah' },
  'mic': { name: 'Micah',             book: 'Micah' },
  'nam': { name: 'Nahum',             book: 'Nahum' },
  'hab': { name: 'Habakkuk',          book: 'Habakkuk' },
  'zep': { name: 'Zephaniah',         book: 'Zephaniah' },
  'hag': { name: 'Haggai',            book: 'Haggai' },
  'zec': { name: 'Zechariah',         book: 'Zechariah' },
  'mal': { name: 'Malachi',           book: 'Malachi' },

  'mat': { name: 'Matthew',           book: 'Matthew' },
  'mrk': { name: 'Mark',              book: 'Mark' },
  'luk': { name: 'Luke',              book: 'Luke' },
  'jhn': { name: 'John',              book: 'John' },
  'act': { name: 'Acts',              book: 'Acts' },
  'rom': { name: 'Romans',            book: 'Romans' },
  '1co': { name: '1 Corinthians',     book: '1Corinthians' },
  '2co': { name: '2 Corinthians',     book: '2Corinthians' },
  'gal': { name: 'Galatians',         book: 'Galatians' },
  'eph': { name: 'Ephesians',         book: 'Ephesians' },
  'php': { name: 'Philippians',       book: 'Philippians' },
  'col': { name: 'Colossians',        book: 'Colossians' },
  '1th': { name: '1 Thessalonians',   book: '1Thessalonians' },
  '2th': { name: '2 Thessalonians',   book: '2Thessalonians' },
  '1ti': { name: '1 Timothy',         book: '1Timothy' },
  '2ti': { name: '2 Timothy',         book: '2Timothy' },
  'tit': { name: 'Titus',             book: 'Titus' },
  'phm': { name: 'Philemon',          book: 'Philemon' },
  'heb': { name: 'Hebrews',           book: 'Hebrews' },
  'jas': { name: 'James',             book: 'James' },
  '1pe': { name: '1 Peter',           book: '1Peter' },
  '2pe': { name: '2 Peter',           book: '2Peter' },
  '1jn': { name: '1 John',            book: '1John' },
  '2jn': { name: '2 John',            book: '2John' },
  '3jn': { name: '3 John',            book: '3John' },
  'jud': { name: 'Jude',              book: 'Jude' },
  'rev': { name: 'Revelation',        book: 'Revelation' },
};

// initCustomTags(): triggered after parsing the book, before generating output and pages
function initCustomTags(_config) {
  // expose our config in parent scope (for global access)
  config = _config;
  //console.log(`***INFO*** initCustomTags() XX retaining plugin config object: `, {config});
}

//*-----------------------------------------------------------------------------
//* Our Custom Tag Processors
//*    
//* ENHANCEMENT NOTE (2/12/2024)
//* ============================
//* Any of these Custom Tags can be applied:
//*    
//*  - "pre"  processor: to the markdown
//*           - using an 'M' Custom Tag Delimiter (standing for "Macro", per the original release)
//*             ... e.g. M{ fn(arg) }M
//*           - This is the "normal" usage pattern BY FAR!
//*    
//*  - "post" processor: to the HTML
//*           - using a 'P' Custom Tag Delimiter (standing for "Post Macro", a NEW enhancement)
//*             ... e.g. P{ fn(arg) }P
//*           - This option is NOT used very often.
//*           - However it is VERY useful to inject html containers to a large section of markdown,
//*             without disrupting MarkDown process (see: inject() custom tag below)
//*    
//* Regular Expressions
//* ===================
//* Here is some insight on the regular expressions found in this process:
//* 
//* The general format of our Custom Tag is as follows:
//* 
//*   M{ fn(arg) }M
//* 
//* - to keep the footprint small, we use cryptic identifier ('M' stands for Macro)
//* - fn:  is the Custom Tag function that emits the desired content (typically html)
//* - arg: is the argument passed into the function.  In our usage, this will always 
//*        be a literal ... either a string, or named arguments (via a JSON obj).
//* 
//*   Multi Line
//*   ==========
//* 
//*   We support these macro tags spanning multiple lines.  This is necessary in
//*   the case where the arg is large (a complex JSON structure), but it can also
//*   occur when you format the paragraphs of your MarkDown.
//* 
//*   This is where the regex becomes more complex (handling line breaks).
//*   Our process has 3 specific regex:
//*     1. the primary matcher  (see: customTagRegex)
//*     2. the function matcher (see: fnNameMatch)
//*     3. the argument matcher (see: argMatch)
//* 
//*   Before multi-line requirement, our regex were relatively straight forward.
//* 
//*   - The key quirky aspect of supporting multi-line is `.` regexp ... which 
//*     matches ANY char EXCEPT line break.
//* 
//*   - To address that, we REPLACE `.` WITH `[\w\W]` ... a set of word-char
//*     and non-word-char (INCLUDING line break).
//* 
//*   - When you apply the `?` qualifier to this (zero or more), we REPLACE
//*     `.*` WITH `[\w\W]*`.
//* 
//*   - The next problem, is this expression becomes to aggressive, swallowing
//*     up multiple customTags in one massive expression (NOT GOOD).
//* 
//*     To fix this we apply the `?` lazy qualifier, to pull back on this.
//* 
//* 
//*   BOTTOM LINE:
//*   ===========
//* 
//*     ANY `.*` expression is REPLACED with `[\w\W]*?`.
//* 
//*     Hope this gives you a better understanding :-)
//* 
//* 
//*   Multi Line (one more thing)
//*   ==========
//* 
//*    One last point on Multi Line custom tags.  This point is an
//*    instruction to the user of Custom Tags.  In the course of formatting
//*    your MarkDown, it is possible that a Custom Tag string argument could
//*    be re-formatted into multi lines.
//*    
//*    For example:
//*    
//*      M{ bibleLink('JHN.5.29@@John 5:29') }M
//*    
//*    Could be reformatted as follows (in the context of other text around it):
//*    
//*      M{ bibleLink('JHN.5.29@@John
//*      5:29') }M
//*    
//*    The problem with this, is the string argument is NOT valid.
//*    
//*    To fix this issue, the user should always use Template Literals for
//*    their string literals (i.e. THIS: ` NOT THIS: '); The reason for this
//*    is string template literals can span multiple lines.  Following this
//*    heuristic, the following macro is valid:
//*    
//*      M{ bibleLink(`JHN.5.29@@John
//*      5:29`) }M
//*   
//*-----------------------------------------------------------------------------
function processCustomTags(_forPage,  // ex: 'Hosea.md'
                           content,   // can be markdown -or- HTML (depending on when invoked: pre/post processor)
                           custTagDelim='M') { // either 'M' for preProcessor -or- 'P' for postProcessor (see: "ENHANCEMENT NOTE" above)

  // retain our active forPage diagnostic
  forPage = _forPage;

  // TEMP DIAG (for a single page of interest) to see what the html looks like BEFORE WE TOUCH IT
  // if (forPage === 'settings.md' && custTagDelim === 'P') {
  //   console.log(`HERE IS THE ENTIRE PAGE BEFORE PROCESSING: ${content}`);
  // }

  // define our generic customTag regular expression matcher
  // ... a global matcher to find all occurances (see /g)
  // EX: M{ zoomableImg(`Mark_BP`) }M
  //forPage==='MyFaith.md' && console.log(`XX before customTagRegex`);
//const customTagRegex = /M{\s*\w*.*\s*}M/g;       // ORIGINAL
  let   customTagRegex = /M{\s*\w*[\w\W]*?\s*}M/g; // FIX: Multi Line (see "BOTTOM LINE" note above)
//const customTagRegex = /\d+/g; // TEMP - used for TEST (two digits) ... "ONE:[22] ... TWO:[44] ... THREE[33]";

  // for postProcessor, use Post Macro tags ..........................    P{ fn(arg) }P     (see: "ENHANCEMENT NOTE" above)
  // ... we also SUCK UP the <p>...</p> tags injected by Markdown: ... <p>P{ fn(arg) }P</p> ... allowing us to place html containers across markdown processed code!
  if (custTagDelim !== 'M') {
//  customTagRegex = /P{\s*\w*[\w\W]*?\s*}P/g;         // SAME as above, just replace P for M
    customTagRegex = /<p>P{\s*\w*[\w\W]*?\s*}P<\/p>/g; // SUCK UP "extraneous paragraph tags too": <p>...</p>
  }

  // Process each match separately
  // NOTE: RegExp.exec() API: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/exec
  //forPage==='MyFaith.md' && console.log(`XX before match loop`);
  let match;
  while ((match = customTagRegex.exec(content)) !== null) {
    //forPage==='MyFaith.md' && console.log(`XX INSIDE match loop`);

    // the matched substring (customTag)
    const customTag = match[0];
    //forPage==='MyFaith.md' && console.log(`\n\n\n\n\nXX in page ${forPage}, found customTag: ${customTag}`);

    // the starting index of the match
    const startIndex = match.index;

    // forPage==='MyFaith.md' && console.log(`XX found customTag match: `, {customTag, startIndex});

    // resolve the dynamic content
    // ... which varies by customTag (identifying the function, params, etc.)
    const dynamicContent = resolveDynamicContent(customTag, custTagDelim);

    // replace the  customTag with our dynamicContent
    content = content.substring(0, startIndex) +
               dynamicContent +
               content.substring(startIndex + customTag.length);

    //forPage==='MyFaith.md' && console.log(`\n\n\nXX ITTERATE RESULT: ${content}`); // TOO BIG (entire page)
  }

  return content;
}

module.exports = {
  initCustomTags,
  processCustomTags,
  completedCheckBox, // extra export: needed by - preProcessPage.js
};



//***
//*** ALL registered customTag processors
//***

const customTagProcessors = {
  zoomableImg,
  youTube,
  completedCheckBox,
  sermonLink,
  studyGuideLink,
  bibleLink,
  sermonSeries,
  summarizeSermonSeries,
  memorizeVerse,
  toc,
  collapsibleSection,
  collapsibleSectionEnd,
  inject,
  userName,
  userEmail,
  injectSyncNote,
  devoGHStart,
  devoGHEnd,
  devoGHClose,
  devoGHSeries,
};

//***
//*** ENTRY POINT: resolve the dynamic content of the supplied customTag
//*** ... we glean the function to invoke -AND- the arg ... from the supplied customTag
function resolveDynamicContent(customTag, custTagDelim) {

  // setup assertion utility
  const verify = check.prefix(`violation in page: ${forPage} ... `);

  //forPage==='MyFaith.md' && console.log(`XX DYNO for customTag: '${customTag}'`);

  // extract the function to call
  const fnNameMatch = customTag.match(/\s*(\w*)\(.*/); // ORIGINAL - is fine as fnName cannot span multi-lines (see "BOTTOM LINE" note above)
  const fnName      = fnNameMatch && fnNameMatch[1];
  const fn          = fnName && customTagProcessors[fnName];
  verify(fn, `NO registered function: "${fnName}" for customTag: "${customTag}"`);

  // extract the arg "{id: 'myid'}" part
//const argMatch = customTag.match(/.*\((.*?)\).*/);                  // ORIGINAL
//const argMatch = customTag.match(/[\w\W]*?\(([\w\W]*?)\)[\w\W]*?/); // FIX: Multi Line (see "BOTTOM LINE" note above), PROB: premature right paren
  let   argMatch = customTag.match(/[\w\W]*?\(([\w\W]*?)\)\s*}M/);    // FIX: Multi Line (see "BOTTOM LINE" note above), FIX:  premature right paren

  // for postProcessor, use Post Macro tags ... P{ fn(arg) }P  (see: "ENHANCEMENT NOTE" above)
  if (custTagDelim !== 'M') {
    argMatch = customTag.match(/[\w\W]*?\(([\w\W]*?)\)\s*}P/); // ... SAME as above, just replace P for M ... extraneous paragraph tags just work (because we are in the arg)
  }

  let argStr = argMatch && argMatch[1];
  let argObj;
  //forPage==='MyFaith.md' && console.log(`XX in page ${forPage}, DYNO extracted: `, {fnName, argStr});

  // NOTE: String Literals in "post" Processing
  // for "post" processing of HTML, we have to be careful of what the Markdown has done to our CustomTag
  //   1. We can't use template strings in the usage of our tags (the argument)
  //      THIS:    P{ inject(`<div id="sign-in-form-guest">`) }P
  //      BECOMES: P{ inject(<code>&lt;div id=&quot;sign-in-form-guest&quot;&gt;</code>) }P
  //      OUCH!!
  //      BOTTOM LINE: use single tics (not template strings)
  //                   P{ inject('<div id="sign-in-form-guest">') }P
  //   2. Even after using single tics for our argument, MarkDown does some stuff (less intrusive):
  //      THIS:    P{ inject('<div id="sign-in-form-guest">') }P
  //      BECOMES: P{ inject(&#39;<div id="sign-in-form-guest">&#39;) }P
  //      THIS IS SALVAGEABLE ... we simply replace "&#39;" with "'" <<< in the next expression!!!
  argStr = argStr.replace(/&#39;/g, "'");

  // ALSO:
  // CHANGE: &lt;  TO: <
  // CHANGE: &gt;  TO: >
  argStr = argStr.replace(/&lt;/g, '<');
  argStr = argStr.replace(/&gt;/g, '>');

  // TEMP DIAG: see what the argStr looks like (for a specific example) in both pre/post processing
  // if (argStr && argStr.includes('sign-in-form-guest')) {
  //   console.log(`xx DIAG: argStr: "${argStr}" in customTag: "${customTag}"`);
  // }

  // convert to a json object
  if (argStr === null || argStr === undefined) { // something like a missmatch of string literal ... ('id`)
    verify(false, `argument is NOT a valid JavaScript reference, for customTag: "${customTag}"`);
  }
  else if (argStr.trim().length === 0) { // empty string is an undefined entry ... i.e. no argument
    argObj = undefined;
  }
  else { // otherwise, convert argStr into a JS object
    try {
      // NOTE: JSON.parse() requires a well formed JSON object (with double quotes for names, and values, etc.)
      //       This can be done, but it is a bit ugly in our markdown.
      //       To solve this we use eval(), which is typically a security risk (but I am in a closed environment here - so I trust the markdown)
      // argObj = JSON.parse(argStr);
      argObj = eval(`(${argStr})`); // ... the extra parans ensure the string is treated as an expression
      //forPage==='MyFaith.md' && console.log(`XX DYNO argObj: `, {argObj});
    }
    catch (err) {
      verify(false, `argument is NOT a valid JavaScript reference, for argStr: "${argStr}" in customTag: "${customTag}" ... ${err.message}`);
    }
  }

  // invoke our registered customTagProcessor
  const dynamicContent = fn(argObj);

  // that's all folks :-)
  return dynamicContent;
}

// Sandbox Test: https://playcode.io/javascript
//   const inputStr    = "ONE:[22] ... TWO:[44] ... THREE[33]";
//   const resolvedStr = processMarkdown(inputStr);
//   console.log({inputStr, resolvedStr});
//
// OUTPUT:
//   DYNO for customTag: '22'
//   ITTERATE RESULT: ONE:[Dyno Content] ... TWO:[44] ... THREE[33]
//
//   DYNO for customTag: '44'
//   ITTERATE RESULT: ONE:[Dyno Content] ... TWO:[Dyno Content] ... THREE[33]
//
//   DYNO for customTag: '33'
//   ITTERATE RESULT: ONE:[Dyno Content] ... TWO:[Dyno Content] ... THREE[Dyno Content]
//
//   inputStr:    "ONE:[22] ... TWO:[44] ... THREE[33]"
//   resolvedStr: "ONE:[Dyno Content] ... TWO:[Dyno Content] ... THREE[Dyno Content]"



//*-----------------------------------------------------------------------------
//* zoomableImg(id)
//* 
//* Inject the html to render a "large" image that is "zoomable",
//* wiring up the needed JavaScript hooks that implements this.
//* 
//* Parms:
//*   - id - The base name of the .png img file ... {id}.png
//* 
//* Custom Tag:
//*   M{ zoomableImg(`Mark_BP`) }M
//* 
//* Replaced With:
//*   <center>
//*     <figure>
//*       <div id="Mark_BP"></div>
//*       <figcaption>Hover to zoom, Click to open in new tab</figcaption>
//*     </figure>
//*   </center>
//*   <script>
//*     fw.addZoomableImage('Mark_BP', 'Mark_BP.png', 75);
//*   </script>
//*-----------------------------------------------------------------------------
function zoomableImg(id) {

  // parameter validation
  const self = `zoomableImg('${id}')`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);
  // ... id
  checkParam(id,           'id is required');
  checkParam(isString(id), 'id must be a string (the base name of the .png img file)');

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  return `${diag}
<!-- START Custom Tag: ${self} -->
<center>
  <figure>
    <div id="${id}"></div>
    <figcaption>Hover to zoom, Click to open in new tab</figcaption>
  </figure>
</center>
<script>
  withFW( ()=>fw.addZoomableImage('${id}', '${id}.png', 75) )
</script>

<!-- END Custom Tag: ${self} -->
`;
}


//*-----------------------------------------------------------------------------
//* youTube(id)
//* 
//* Inject the html to render an in-line YouTube video.
//* 
//* Parms:
//*   - id - The YouTube video id to display.
//* 
//* Custom Tag:
//*   M{ youTube(`ZBLKrNVffgo`) }M
//* 
//* Replaced With:
//*   
//*   <div style="width: 100%; aspect-ratio: 21/9; text-align: center; ">
//*     <iframe name="${id}"
//*             id="${id}"
//*             style="width: 80%; height: 100%;"
//*             src="https://www.youtube.com/embed/${id}"
//*             frameborder="0"
//*             allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
//*             allowfullscreen></iframe>
//*   </div>
//*-----------------------------------------------------------------------------
function youTube(id) {

  // parameter validation
  const self = `youTube('${id}')`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);
  // ... id
  checkParam(id,           'id is required');
  checkParam(isString(id), 'id must be a string (the YouTube video id to display)');

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  return `${diag}
<!-- START Custom Tag: ${self} -->

<div style="width: 100%; aspect-ratio: 21/9; text-align: center; ">
  <iframe name="${id}"
          id="${id}"
          style="width: 80%; height: 100%;"
          src="https://www.youtube.com/embed/${id}"
          frameborder="0"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen></iframe>
</div>

<!-- END Custom Tag: ${self} -->
`;
}


//*-----------------------------------------------------------------------------
//* completedCheckBox(id)
//* 
//* Inject the html to render a labeled input checkbox, specific to the
//* completed status of the blog.
//* 
//* Parms:
//*   - id:    the blog's completed status id, 
//*            with an optional label (delimited with @@),
//*            and an optional additionalHTML (delimited with ##)
//*            EX: - 'Mark' ........... 'Mark' id with no label
//*                - '20100425@@1.' ... '20100425' id with '1.' label
//*                - 'audioPlay_php_4_8##class="audio-play"@@Hello' ... 'audioPlay_php_4_8' id,
//*                                                                     with 'Hello' label, 
//*                                                                     and 'class="audio-play"' additionalHTML
//*                - 'audioPlay_php_4_8##class="audio-play"' .......... 'audioPlay_php_4_8' id, with no label,
//*                                                                     and 'class="audio-play"' additionalHTML
//* 
//*   NOTE: additionalHTML: an optional string, that is injected in the `<input type-checkbox" ...>` element.
//*                         EX: `class="audio-play"` that can orchestrate additional styling.
//* 
//* Custom Tag:
//*   M{ completedCheckBox(`Mark@@Book Completed`) }M ... for book completed
//*   M{ completedCheckBox(`Mark`) }M                 ... label is optional
//*   M{ completedCheckBox(`20100425@@1.`) }M         ... for sermon series completed (in table)
//*   M{ completedCheckBox(`audioPlay_php_4_8##class="audio-play"`) }M  ... a specialty checkbox styled with an audio icon
//* 
//* Replaced With:
//*   <label><input type="checkbox" data-completions onclick="fw.handleCompletedCheckChange(this);" id="Mark">Book Completed</label>
//*-----------------------------------------------------------------------------
function completedCheckBox(_id) {

  // parameter validation
  const tick       = isString(_id) ? "`" : "";
  const self       = `completedCheckBox(${tick}${_id}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... id
  checkParam(_id,           'id is required');
  checkParam(isString(_id), `id must be a string (the blog's completed status id)`);

  // ... split out the optional label and optional additionalHTML
  const [idStaged, label='']    = _id.split('@@');
  const [id, additionalHTML=''] = idStaged.split('##');

  // expand our customTag as follows
  // NOTE: For customTags used in table processing, the diag/comments are JUST TOO MUCH!
  //       We simplify:
  //       - No HTML comment
  //       - diag: CCB ... for completedCheckBox
  // NOTE: To avoid problems intermizing MarkDown and HTML, we just in-line our insertion (i.e. NO cr/lf).
  //       EX USAGE:
  //          1. M{ completedCheckBox(`Genesis`) }M {{book.Genesis}} ........... example: OldTestament.md
  //          2. const checkBox = completedCheckBox(`${bibleBook}@@Book Completed`) ... see: FireWithin/gitbook-plugin-my-plugin/preProcessPage.js
  //          3. DIRECTLY invoked in sermonSeriesTable()
  const diag = config.revealCustomTags ? `<mark>CCB</mark>` : '';
  // ... we vary our hover tool-tip message DUE TO multi use of this macro
  const toolTipQualifier = additionalHTML.includes('audio-play') ? 'Audio Playback' : 'Completion Status';
  const toolTip          = `Toggle ${toolTipQualifier} (automatically saved)`;
  return `${diag}<label title="${toolTip}"><input type="checkbox" ${additionalHTML} data-completions onclick="fw.handleCompletedCheckChange(this);" id="${id}">${label}</label>`;
}


//*-----------------------------------------------------------------------------
//* sermonLink(ref)
//* 
//* Inject an html link (via the <a> tag) for a specific sermon.
//* 
//* Parms:
//*   - ref: The ref source that generates the `<a>` tag (see EXAMPLES for full syntax)
//* 
//*   NOTE: 'xttp' will be interpreted as 'http' - as a work-around of markdown auto-linking http strings into an html link
//*         ... specifically when used in our P{ tag macro (post-process-tags after the markdown phase)
//*   
//*   EXAMPLE:
//*     - '20131113'                  ... A Cornerstone sermon, ref: '20131113', title: DEFAULTS TO 'Teaching')
//*     - '20210418@@Pray Like Jesus' ... A Cornerstone sermon, ref: '20210418', title: 'Pray Like Jesus'
//*     - 'TXT@@Sacrificed'           ... a text only item (i.e. NO link),       title: 'Sacrificed'
//*     - 'YT:ytHash@@Talk to MiMa'   ... A YouTube link, ref: 'https://www.youtube.com/watch?v=ytHash', title: 'Talk to MiMa'
//*     - 'xttps://www.youtube.com/watch?v=otrqzITuSqE@@Oxford Mathematician Destroys Atheism'
//*       ... a self-contained URL link
//*           NOTE: This can be used for any generic URL/Label (not really sermon specific)
//* 
//* Custom Tag:
//*   M{ sermonLink(`20210418@@Pray Like Jesus`) }M
//* 
//* Replaced With:
//*   <a href="https://cornerstonechapel.net/teaching/20210418" target="_blank">Pray Like Jesus</a>
//*-----------------------------------------------------------------------------
function sermonLink(_ref) {

  // parameter validation
  const tick       = isString(_ref) ? "`" : "";
  const self       = `sermonLink(${tick}${_ref}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... ref
  checkParam(_ref,           'ref is required');
  checkParam(isString(_ref), `ref must be a string (the sermon reference)`);

  // ... split out the optional title
  const [rawRef, title='Teaching'] = _ref.split('@@');

  // ... special process: interpret 'xttp' as 'http'
  //     BECAUSE: markdown will auto-link http strings into an <a> tag
  //              specifically when used in our P{ tag macro (post-process-tags after the markdown phase)
  const ref = rawRef.replace('xttp', 'http');

  // ... devise our url, defaulting to a Cornerstone sermon
  let url = ``;
  if (ref.startsWith('http')) {
    url = ref;
  } 
  else if (ref.startsWith('YT:')) {
    const youTubeHash = ref.substring(3);
    url = `https://www.youtube.com/watch?v=${youTubeHash}`;
  } 
  else {
    url = `https://cornerstonechapel.net/teaching/${ref}`;
  }

  // expand our customTag as follows
  // NOTE: For customTags used in table processing, the diag/comments are JUST TOO MUCH!
  //       We simplify:
  //       - No HTML comment
  //       - diag: SL ... for sermonLink
  // NOTE: To avoid problems intermizing MarkDown and HTML, we just in-line our insertion (i.e. NO cr/lf).
  //       EX USAGE:
  //          1. M{ sermonLink(`20210418@@Pray Like Jesus`) }M ........... in theory (not used outside of table series)
  //          2. DIRECTLY invoked in sermonSeriesTable()
  const diag = config.revealCustomTags ? `<mark>SL</mark>` : '';
  // ... we vary our hover tool-tip message DUE TO multi use of this macro
  let toolTip = 'Launch this site'; // ... generic fallback ... ex: https://www.youtube.com/watch?v=Gjx92HC3ax8 (Specials / End Times / The Antichrist, The Rapture, and 2nd Coming of Jesus Explained
  if (title.includes('RoundTable')) { // ... ex: ✦RoundTable✦
    toolTip = 'Launch this Chosen Round Table';
  }
  else if (url.includes('thechosen') ||        // ... ex: https://watch.thechosen.tv/video/184683594334
           url.includes('bible.com/videos')) { // ... ex: https://www.bible.com/videos/41889-101-i-have-called-you-by-name
    toolTip = 'Launch this Chosen Episode';
  }
  else if (url.includes('cornerstonechapel.net/teaching')) { // ... ex: https://cornerstonechapel.net/teaching/20130206/
    toolTip = 'Launch this Sermon';
  }
  else if (url.includes('amazon.com/gp/video')) { // ... ex: https://www.amazon.com/gp/video/detail/0IYDSQC9CRAU47ZRIN1CGVZMSC
    toolTip = 'Launch this House of David Episode';
  }
  // ... TXT ref, generates a text item only (i.e. NO link)
  return ref==='TXT' ? title : `${diag}<a title="${toolTip}" href="${url}" target="_blank">${title}</a>`;
}


//*-----------------------------------------------------------------------------
//* studyGuideLink(ref)
//* 
//* Inject an html link (via the <a> tag) for the Study Guide of a specific sermon.
//* 
//* Parms:
//*   - ref: The sermon reference, for this Study Guide.
//* 
//*     ALSO, this can be used to inject a completely different link (say a devotion)
//*     using the following format: `url@@label`
//*       EXAMPLE: `https://bible.com/reading-plans/snip.snip@@Devotion (Bible App)`
//* 
//* Custom Tag:
//*   M{ studyGuideLink(`20210418`) }M
//* 
//* Replaced With:
//*   <a href="https://assets01.cornerstonechapel.net/documents/studyguides/20210418.pdf" target="_blank">Study Guide</a>
//*-----------------------------------------------------------------------------
function studyGuideLink(ref) {

  // parameter validation
  const tick       = isString(ref) ? "`" : "";
  const self       = `studyGuideLink(${tick}${ref}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... ref
  checkParam(ref,           'ref is required');
  checkParam(isString(ref), `ref must be a string (the sermon reference for this Study Guide)`);

  // DEFAULT our url/link - to a Cornerstone sermon Study Guide
  let url  = `https://assets01.cornerstonechapel.net/documents/studyguides/${ref}.pdf`;
  let aTag = `<a title="Launch this Study Guide" href="${url}" target="_blank">Study Guide</a>`;
  // interpret independant link
  if (ref.includes('@@')) {
    const [ref2, title] = ref.split('@@');
    checkParam(isString(title), `expecting 'link@@title' for this Study Guide`);
    // ... we vary our hover tool-tip message DUE TO multi use of this macro
    const toolTip = ref2.includes('the-chosen-bibleproject') ? 'Launch this Chosen Devotion' : 'Launch this site';
    aTag = `<a title="${toolTip}" href="${ref2}" target="_blank">${title}</a>`;
  }

  // expand our customTag as follows
  // NOTE: For customTags used in table processing, the diag/comments are JUST TOO MUCH!
  //       We simplify:
  //       - No HTML comment
  //       - diag: SGL ... for studyGuideLink
  // NOTE: To avoid problems intermizing MarkDown and HTML, we just in-line our insertion (i.e. NO cr/lf).
  //       EX USAGE:
  //          1. M{ studyGuideLink(`20210418`) }M ........... in theory (not used outside of table series)
  //          2. DIRECTLY invoked in sermonSeriesTable()
  const diag = config.revealCustomTags ? `<mark>SGL</mark>` : '';
  return `${diag}${aTag}`;
}


//*-----------------------------------------------------------------------------
//* bibleLink(ref)
//* 
//* Inject a Bible html link (via the <a> tag) for a specific verse.
//* 
//* NOTE: This macro can generate a bible link for a specific Bible Translation, 
//*       or dynamically adjust to the user preferred Bible Translation.
//* 
//* Parms:
//*   - ref: The Bible verse, consisting of BOTH the ref (per the YouVersion API)
//*          and title (delimited with @@).  Optionally a third element can be supplied,
//*          which is a specific bibleTranslation (e.g. NKJV)
//* 
//*          Multiple Entries are supported (delimited with ##).
//* 
//*          Line breaks can be optionally requested (between entries), by starting the entry with 'CR:'
//* 
//*          EXAMPLE:
//*            - 'rev.21.6-8@@Rev 21:6-8'                        <<< single entry (dynamically referencing the User desired Bible Translation)
//*            - 'rev.21.6-8@@Rev 21:6-8@@NKJV'                  <<< single entry (with a specific Bible Translation - NKJV)
//*            - 'rev.21.6-8@@Rev 21:6-8##rev.22.3@@Rev 22:3'    <<< multiple entries
//*            - 'rev.21.6-8@@Rev 21:6-8##rev.22.3@@CR:Rev 22:3' <<< multiple entries, with line breaks (cr/lf)
//* 
//* Custom Tag:
//*   M{ bibleLink(`rev.21.6-8@@Revelation 21:6-8`) }M
//* 
//* Replaced With:
//*   <a href="#" onmouseover="fw.alterBibleVerseLink(event, 'rev.21.6-8')" target="_blank">Revelation 21:6-8</a>
//* 
//*   NOTE: Dynamic links are implemente by interacting with fw.alterBibleVerseLink(),
//*         which adjusts the href - honoring the UserPref: Bible Translation.
//*-----------------------------------------------------------------------------
function bibleLink(_ref) {

  // parameter validation
  const tick       = isString(_ref) ? "`" : "";
  const self       = `bibleLink(${tick}${_ref}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... ref
  checkParam(_ref,           'ref is required');
  checkParam(isString(_ref), `ref must be a string (the Bible verse)`);

  // our content to return
  let content = '';

  // expand our customTag as follows
  // ... iterate over all entries found in the supplied reference
  const entries      = _ref.split('##');
  let   isFirstEntry = true;
  entries.forEach( (entry) => {

    // split out the ref/title
    let [ref, title, bibleTranslation=''] = entry.split('@@');
    // ... validate ref
    ref = ref.toLowerCase();
    const bibleRefCode = ref.split('.')[0].toLowerCase(); // everything up to the first '.' ... EX: '1sa'
    const crossRef     = scriptureCrossRef[bibleRefCode];
    checkParam(crossRef, `ref ('${ref}') has a bible code that is NOT supported by YouVersion Bible App (the first part of the ref string parameter, delimited with @@ ... '${entry}')`);
    // ... validate title
    checkParam(title, `title is required (the second part of the ref string parameter, delimited with @@ ... '${entry}')`);
    // ... validate bibleTranslation ... only when supplied
    if (bibleTranslation) {
      checkParam(_bibleTranslations.includes(bibleTranslation), `${bibleTranslation} is NOT a valid translation. Supported translations are: ${_bibleTranslations}`);
    }

    // process optional cr/lf
    const isCR = title.startsWith('CR:');
    let   crLf = isFirstEntry ? '' : ', ';
    if (isCR) {
      title = title.slice(3);
      crLf  = '<br/>';
    }

    // update our content with the live scripture link!
    // ... KEY FEATURE: style prevents scripture from wrapping
    // 06/2026: YouVersion decided that all scripture ref codes must be UPPER-CASE (else gens a "not found") ... only impacts YouVersion Web (NOT App)
    ref = ref.toUpperCase();
    // we generate two different links, depending on bibleTranslation
    if (bibleTranslation) { // ... a specific bibleTranslation requested (typically because of quoted text on this page)
      const bibleTranslationCode = bibleTranslations[bibleTranslation].code;
      // verse link using the specifiect bible translation
      content += `${crLf}<a href="https://bible.com/bible/${bibleTranslationCode}/${ref}.${bibleTranslation}" style="white-space: nowrap;" title="Launch this scripture in the Bible App (${bibleTranslation})" onclick="return fw.notifyUserOfAnyYouVersionIssues()" target="_blank">${title} (${bibleTranslation})</a>`;
      // ⓘ info link with hover explanation ... linking to the preferred bibleTranslation of the user
      content += `&nbsp;<a href="#" style="white-space: nowrap; font-size: 0.7em; font-weight: bold;" title="${bibleTranslation} was used because of quoted text on this page. Click this ⓘ icon to launch your preferred translation." onclick="return fw.notifyUserOfAnyYouVersionIssues()" onmouseover="fw.alterBibleVerseLink(event, '${ref}')" target="_blank">ⓘ</a>`;
    }
    else { // ... use the prefered bibleTranslation of the user
      content += `${crLf}<a href="#" style="white-space: nowrap;" title="Launch this scripture in the Bible App" onclick="return fw.notifyUserOfAnyYouVersionIssues()" onmouseover="fw.alterBibleVerseLink(event, '${ref}')" target="_blank">${title}</a>`;
    }

    // generate a side-link that navigates to the FireWithin bible-book of the verse we are generating
    // ... ONLY generated when we are NOT already in this book
    const bibleBook     = crossRef.book; // ex: '1Samuel'
    const bibleBookName = crossRef.name; // ex: '1 Samuel'
    if (`${bibleBook}.md` !== forPage) { // we are expanding a different book from what the scripture reference is

      // temporary diagnostic to fully proove this is working
      // if (bibleRefCode === '1sa') { // ... limited to 1 Samuel (otherwise the LOGS are TOO BIG)
      //   console.log(`XX generating a 1 Samuel scripture reference (${ref}) within a DIFFERENT page: ${forPage}`);
      // }

      // generate the side-link
      // ... a colored char at the end of the scripture reference
      //     - &bull;  ... is smaller bullet
      //     - &#9679; ... is a bigger bullet
      //     - ↗       ... nice indicator recognized as "go somewhere else"
      //     - ⬈      ... bolder up-arrow
      //     - &#9675; ... hollow circle - slightly more discoverable
      // ... colors:
      //     - red        ... too much
      //     - #7c3aed;   ... more subtle purple
      //     - #ff00bf;   ... bright pink
      // ... bolder
      //     - style with: font-weight: bold; font-size: 1.1em;
      content += `<a href="" title="Go to the Fire Within ${bibleBookName} page" onclick="event.preventDefault(); fw.navigateToPageSection('${bibleBook}.html');">&nbsp;<span style="color:#ff00bf; font-weight: bold; font-size: 1.1em;">↗</span></a>`;
    }

    // no longer first entry :-)
    isFirstEntry = false;
  });

  // that's all folks :-)
  // NOTE: For customTags used in table processing, the diag/comments are JUST TOO MUCH!
  //       We simplify:
  //       - No HTML comment
  //       - diag: BL ... for bibleLink
  // NOTE: To avoid problems intermizing MarkDown and HTML, we just in-line our insertion (i.e. NO cr/lf).
  //       EX USAGE:
  //          1. M{ bibleLink(`rev.21.6-8@@Revelation 21:6-8`) }M
  //          2. DIRECTLY invoked in sermonSeriesTable()
  const diag = config.revealCustomTags ? `<mark>BL</mark>` : '';
  return `${diag}${content}`;
}


//*-----------------------------------------------------------------------------
//* Book-Based Sermon Series info, held in a JS global context of our build process, to be used by summarizeSermonSeries() macro
//*-----------------------------------------------------------------------------
const _bookSermonSeries = [
  // SPEC:
  // {
  //   id:       '20130206',      // YYYYMMDD - used to sort entries -AND- glean the series start date: MM/DD/YYYY
  //   book:     '1Thessalonians' // Book of the Bible
  //   sundays:  true,            // true: Sundays, false: MidWeek
  //   weeks:    23,              // duration in weeks
  //   archived: false,           // determines if the series is archived or not
  // },
];

// helper function
function accum_bookSermonSeries(id, book, seriesType, weeks, archived) {

  // ignore (no-op) seriesType of 'Other'
  // ... only interested in 'Sundays'/'MidWeek'
  if (seriesType === 'Other') {
    return;
  }

  // ignore (no-op) entries that have already been registered
  // ... accommodates pre-population of known archived entries WHEN still in system (to promote Study Guides)
  // ... NOTE: we use BOTH id & book to accommodate small bible books whose series span multiple books (ex: 1st, 2nd, 3rd John)
  if (_bookSermonSeries.some(entry => entry.id === id && entry.book === book)) {
    return;
  }

  // add this new entry into our _bookSermonSeries array
  _bookSermonSeries.push({
    id,
    book,
    sundays: seriesType==='Sundays',
    weeks,
    archived,
  });
}

// pre-populate with archived entries
// ... that may or may not still be in sermonSeries()
//     BECAUSE in needed cases, still in sermonSeries()
//     - to accommodate Sermon Series that are still active
//     - or may have moved sermons to YouTube (if you can find them)
//     - EITHER way, THIS cache takes precedence (i.e. will NOT be duplicated)

//                                                      'Sundays'
//                                                      'MidWeek'
//                    (id,         book,                seriesType,   weeks, archived);
accum_bookSermonSeries('20090419', 'Acts',              'Sundays',    12,    true);
accum_bookSermonSeries('20090809', 'Romans',            'Sundays',    6,     true);
accum_bookSermonSeries('20090927', '1Corinthians',      'Sundays',    9,     true);
accum_bookSermonSeries('20091206', '2Corinthians',      'Sundays',    5,     true);
accum_bookSermonSeries('20100131', 'Galatians',         'Sundays',    2,     true);
accum_bookSermonSeries('20100221', 'Ephesians',         'Sundays',    3,     true);
accum_bookSermonSeries('20100321', 'Philippians',       'Sundays',    2,     true);
accum_bookSermonSeries('20100411', 'Colossians',        'Sundays',    2,     true);
accum_bookSermonSeries('20100425', '1Thessalonians',    'Sundays',    2,     true);
accum_bookSermonSeries('20100425', '2Thessalonians',    'Sundays',    1,     true);


// baseline used in summarizeSermonSeries() macro to insure content has been added
const _bookSermonSeriesBASELINE = _bookSermonSeries.length;


//*-----------------------------------------------------------------------------
//* sermonSeries(namedParams)
//* 
//* A comprehensive and responsive table generator that details the full
//* content of an entire sermon series.
//* 
//* Parms:
//*   - namedParams: a comprehensive structure that describes the complete sermon series.
//*                  Please refer to the README for details.
//* 
//* Custom Tag:
//*   M{ sermonSeries(`{ ton-of-options-see-README }`) }M
//* 
//* Replaced With:
//*   <table> ... snip snip ... </table>
//*-----------------------------------------------------------------------------

function sermonSeries(namedParams={}) {
  // parameter validation
  const self       = `sermonSeries(...)`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... verify we are using named parameters
  checkParam(isPlainObject(namedParams), `uses named parameters (check the API)`);
  // extract each parameter
  const {collapsibleSectionID='', includeStudyGuide=true, seriesType='Other', archived=false, entries, ...unknownNamedArgs} = namedParams;

  // ... collapsibleSectionID
  checkParam(isString(collapsibleSectionID), `collapsibleSectionID (when supplied) must be a string - the unique id of the collapsibleSectionID, NOT: ${collapsibleSectionID}`);

  // ... includeStudyGuide
  checkParam(isBoolean(includeStudyGuide), 'includeStudyGuide must be a boolean directive to include/omit StudyGuide column (DEFAULT: true)');

  // ... seriesType
  const valid_seriesType = ['Sundays', 'MidWeek', 'Other'];
  checkParam(isString(seriesType), `seriesType (when supplied) must be a string - one of the following ${valid_seriesType.join(', ')}, NOT: ${seriesType} (DEFAULT: 'Other')`);
  checkParam(valid_seriesType.includes(seriesType), `seriesType must be one of the following ${valid_seriesType.join(', ')}, NOT: ${seriesType} (DEFAULT: 'Other')`);

  // ... archived
  checkParam(isBoolean(archived), 'archived must be a boolean directive, indicating whether this series is archived (DEFAULT: false)');

  // ... entries
  checkParam(entries,          'entries is required');
  checkParam(isArray(entries), `entries must an array of sermon entry directives`);
  checkParam(entries.length>0, `entries array must have at least one entry`);

  // ... unrecognized named parameter
  const unknownArgKeys = Object.keys(unknownNamedArgs);
  checkParam(unknownArgKeys.length === 0,  `unrecognized named parameter(s): ${unknownArgKeys}`);
  // ... unrecognized positional parameter
  //     NOTE:  When defaulting entire struct, arguments.length is 0
  //     ISSUE: In our specific customTag case, our eval() [above] will return the last arg of positional params
  //            so we never get this error ... RATHER the last positional param is picked up as the namedParams :-(
  //            PUNT ON THIS - not all that big of a deal
  checkParam(arguments.length <= 1, `unrecognized positional parameters (only named parameters may be specified) ... ${arguments.length} positional parameters were found`);

  // generate settings object to allow ALL non-entries params to be passed around more easily
  // ... this is legacy structure that was removed from the public API
  const settings = {
    includeStudyGuide,
  };

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // generate the collapsibleSection start (when requested)
  if (collapsibleSectionID) {
    content += collapsibleSection({
      id:     collapsibleSectionID,
      label:  'This Series',
      indent: false,
      initialExpansion: 'open',
    });
  }

  // generate the sermon series table (reflexivly supporting both phone/desktop)
  ['phone', 'desktop'].forEach( (cssClass) => {
    content += expandSermonSeries(settings, entries, checkParam, cssClass);
  });

  // accumulate Book-Based Sermon Series info, held in a JS global context of our build process, to be used by summarizeSermonSeries() macro
  // ... this is strategically placed AFTER our processing, to insure our function parameters are valid
  const bbss_entry   = entries[0];                 // we base our info on the first sermonSeries entry (which is the start the series)
  const bbss_id      = bbss_entry.id;              // this assumes we are using standard YYYYMMDD (e.g. '20130206') ... sortable -and- basis for date (MM/DD/YYYY)
  const bbss_book    = forPage.replace('.md', ''); // e.g. 'Matthew' ... works because we are only using Bible Books (pruned based on seriesType)
  const bbss_weeks   = entries.length;             // the number of entries is the total weeks for this series (only minor issue is if `divider`s are supplied, BUT that does NOT happen for our Bible BOOK series) ... close enough
  accum_bookSermonSeries(bbss_id, bbss_book, seriesType, bbss_weeks, archived);

  // generate the collapsibleSection end (when requested)
  if (collapsibleSectionID) {
    content += collapsibleSectionEnd();
  }

  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;
  return content;
}

// internal helper: expand the entire <table> for the supplied entries
function expandSermonSeries(settings, entries, checkParam, styleClass) {

  //console.log(`XX expandSermonSeries() ... settings: `, settings);

  let content = ``;

  // open our html container (responsively styled to device size)
  content += `<div class="${styleClass}"><table>`;

  // iterrate over each entry, expanding it's content
  let entryNum = 0; // ... we do NOT bump up entryNum for dividers
  entries.forEach( (entry, indx) => {
    if (!entry.divider) {
      entryNum++;
    }
    content += expandSermonEntry(settings, entry, entryNum, checkParam, styleClass);
  });

  // close our html container
  content += `</table></div>`; // ... close container

  // beam me up Scotty :-)
  return content;
}

// internal helper, emit a line-break (<br/>) when supplied truthy is significant
const lineBreakOnSignificant = (truthy) => truthy ? '<br/>' : '';

// internal helper: expand the <tr>/<td> items for the supplied entry
function expandSermonEntry(settings, entry, entryNum, checkParam, styleClass) { // styleClass: 'phone'/'desktop'

  const vertical = styleClass === 'phone';

  // validate our entry (the entry is from our client)
  // ... must be an object
  checkParam(isPlainObject(entry), `entry must be an object`);
  // extract each entry property
  const {id, sermon='Teaching', desc='', scripture, studyGuide, date, relatedDevotions, extraSermonLink, extraLinkInScriptureCell, divider, ...unknownProps} = entry;

  // special case - check divider FIRST ... when supplied process it in-line here and return immediately
  if (divider) {
    checkParam(isString(divider), `entry divider must be a string (the label for a divider entry), NOT: ${divider}`);
    const colSpan = vertical ? 3 : 5; // reflexive number of columns based on phone/desktop
    // return our divider entry immediatly (special case)
    return `<tr class="divider"><td colspan="${colSpan}">${divider}</td></tr>`;
  }

  // ... id <<< USE THIS
  checkParam(id,           'entry id is required');
  checkParam(isString(id), `entry id must be a string, NOT: ${id}`);

  const formattedDateStrFromId = formatDateFromId(id); // either: '11/03/2018' (for a valid date)  -or- '' (for anything else)
  const isCornerstoneEntry     = formattedDateStrFromId ? true : false;

  // ... sermon
  let sermonRef = ''; // ... derivation used in sermonLink(sermonRef) <<< USE THIS when supplied
  if (sermon.includes('@@')) { // self contained 'sermonRef@@Title'
    sermonRef = sermon;
  }
  else if (sermon === 'NONE') { // NO sermon for this entry
    sermonRef = '';
  }
  else { // OMMITED: 'Teaching', -OR- user supplied title ... generate a Cornerstone sermon
    checkParam(isCornerstoneEntry, `plain sermon title: '${sermon}' cannot be used for NON Cornerstone entry ... for entry id: '${id}'`)
    sermonRef = `${id}@@${sermon}`;
  }

  // ... scripture
  if (scripture) { // optional when there is NO scripture <<< USE THIS when supplied
    checkParam(scripture.includes('@@'), `scripture (when supplied) must contain the '@@' delimiter ... for entry id: '${id}'`);
  }
  
  // ... studyGuide
  let studyGuideRef = ''; // ... derivation used in studyGuideLink(studyGuideRef) <<< USE THIS when supplied
  // only applicable when enabled via global settings
  if (settings.includeStudyGuide) {
    if (studyGuide === 'NONE') { // NO studyGuide for this entry
      studyGuideRef = '';
    }
    else if (studyGuide) { // use supplied studyGuide
      studyGuideRef = studyGuide;
    }
    else { // NOT supplied ... use id
      checkParam(isCornerstoneEntry, `id cannot be used for studyGuide for NON Cornerstone entry ... for entry id: '${id}'`)
      studyGuideRef = id;
    }
  }

  // ... date
  let formattedDate = ''; // <<< USE THIS
  if (date) {
    formattedDate = processDateEntry(date); // use supplied date
  }
  else { 
    formattedDate = formattedDateStrFromId; // when NOT supplied, use derivation from id (may be blank)
  }
  checkParam(formattedDate, `a formatted date MUST be supplied EITHER via id prop (for Cornerstone entry), or date prop ... for entry id: '${id}'`)

  // ... relatedDevotions
  if (relatedDevotions) {
    // ... DEPRECATED
    checkParam(false, 'The relatedDevotions parameter of this macro has been deprecated and should NOT be used!');
    checkParam(isArray(relatedDevotions), `relatedDevotions must an array of devotion directives`);
    checkParam(relatedDevotions.length>0, `relatedDevotions array must have at least one entry`);
  }

  // ... extraSermonLink
  if (extraSermonLink) {
    checkParam(isString(extraSermonLink), `extraSermonLink (when supplied) must be a string, NOT: ${extraSermonLink}`);
//  checkParam(extraSermonLink.startsWith('http'), `extraSermonLink (when supplied) must begin with 'http' ... for entry id: '${id}'`);
    checkParam(extraSermonLink.includes('@@'),     `extraSermonLink (when supplied) must contain the '@@' delimiter ... for entry id: '${id}'`);
  }
  // ... extraLinkInScriptureCell
  if (extraLinkInScriptureCell) {
    checkParam(isString(extraLinkInScriptureCell), `extraLinkInScriptureCell (when supplied) must be a string, NOT: ${extraLinkInScriptureCell}`);
    checkParam(extraLinkInScriptureCell.startsWith('http'), `extraLinkInScriptureCell (when supplied) must begin with 'http' ... for entry id: '${id}'`);
    checkParam(extraLinkInScriptureCell.includes('@@'),     `extraLinkInScriptureCell (when supplied) must contain the '@@' delimiter ... for entry id: '${id}'`);
  }

  // ... unrecognized entry properties
  const unknownPropKeys = Object.keys(unknownProps);
  checkParam(unknownPropKeys.length === 0, `unrecognized entry properties: ${unknownPropKeys}`);

  //***
  //*** THIS IS IT: Generate our Entry
  //***

  let content = ``;

  // entry start (table row)
  content += `<tr>`;

  // completed checkbox & entryNum
  content += `<td>`;
  content += completedCheckBox(`${id}@@ ${entryNum}.`);
  content += `</td><td>`;

  // sermon (when supplied)
  content += sermonRef ? sermonLink(sermonRef) : '';
  if (relatedDevotions) { // ... relatedDevotions (when supplied)
    for (const devotion of relatedDevotions) {
      checkParam(isPlainObject(devotion),    `relatedDevotions contains an entry that is NOT a plain object: ${devotion}`);
      content += lineBreakOnSignificant(sermonRef) + expandDevoGHEntry('SERMON', devotion, checkParam, 'UNUSED');
    }
  }
  content += extraSermonLink ? `${lineBreakOnSignificant(sermonRef)}${sermonLink(extraSermonLink)}` : '';
  if (desc) { // add description WHEN defined ... typically LARGE - conditionally displayed at user request
    content += `<i data-fw-desc style="display: none;"><br/>${desc}</i>`;
  }
  content += vertical ? `<br/>` : `</td><td>`; // a vertical layout uses a simple line-feed (within the same cell)

  // scripture (when supplied)
  content += scripture ? bibleLink(scripture) : '';
  content += extraLinkInScriptureCell ? `${lineBreakOnSignificant(scripture)}${sermonLink(extraLinkInScriptureCell)}` : '';
  content += `</td><td>`;

  // date
  content += formattedDate;

  // study guide (when enabled via global settings)
  if (settings.includeStudyGuide) {
    // close prior cell and start new
    content += vertical ? `<br/>` : `</td><td>`; // a vertical layout uses a simple line-feed (within the same cell)

    // study guide (when supplied)
    content += studyGuideRef ? studyGuideLink(studyGuideRef) : '';
    content += `</td>`;
  }
  else { // study guide NOT enabled (via global settings)
    content += `</td>`; // close out prior cell
  }


  // entry end (table row)
  content += `</td>`;

  // beam me up Scotty :-)
  return content;

}

// internal helper
// return a formatted date ('MM/DD/YYYY') from an entry id ('YYYYMMDD'), or empty string ('') if id is NOT a valid date
// NOTE: Cornerstone id's conform to the 'YYYYMMDD' format
function formatDateFromId(id) {
  if (id.length !== 8) return false;

  const year  = parseInt(id.substring(0, 4));
  const month = parseInt(id.substring(4, 6));
  const day   = parseInt(id.substring(6, 8));

  if (isNaN(year) || isNaN(month) || isNaN(day))   return '';
  if (year < 1956 || year > 2040)                  return ''; // ... somewhat arbitrary year validation range
  if (month < 1 || month > 12)                     return '';
  if (day < 1 || day > 31)                         return '';
  if ([4, 6, 9, 11].includes(month) && day === 31) return '';
  if (month === 2 && day === 29 && !(year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0))) return '';
  return formatDate(year, month, day);
}

// internal helper
function formatDate(year, month, day) {
  const monthStr = month.toString().padStart(2, '0');
  const dayStr   = day.toString()  .padStart(2, '0');
  return `${monthStr}/${dayStr}/${year}`;
}

// internal helper
// extra processor of date entry
// ... supporting:
//     'DeepDive:ytHash@@desc[##ytHash@@desc...]'
function processDateEntry(date) {

  // use supplied date as-is (when NO special processing)
  if (!date.startsWith('DeepDive:')) {
    return date;
  }

  // OTHERWISE: interpret 'DeepDive:ytHash@@desc[##ytHash@@desc...]'

  // parameter validation
  const tick       = isString(date) ? "`" : "";
  const self       = `processDateEntry(${tick}${date}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // our content to return
  let content = '';

  const entries = date.slice(9).split('##'); // remove 'DeepDive:' and split by '##' entry delimiter
  let   crLf    = '';
  entries.forEach( (entry) => {
    // split out the ref/title
    let [ytHash, desc] = entry.split('@@');
    // ... validate desc
    checkParam(desc, 'desc is required (the second part of the date string parameter, delimited with @@)');

    // update our content with a YouTube linke
    content += `${crLf}<a title="Launch this Chosen Sleuth Deep Dive" href="https://www.youtube.com/watch?v=${ytHash}" target="_blank">DD:${desc}</a>`;

    crLf = '<br/>'; // subsequent entries have a cr/lf
  });

  return content;
}


//*-----------------------------------------------------------------------------
//* summarizeSermonSeries()
//* 
//* A comprehensive table generator that details a complete history
//* of all sermon series over the years.
//*
//* It includes:
//*
//* - when the series started
//* - a visual segregation of Sunday and Mid Week series
//* - the series duration
//* - and whether is is archived or not
//* 
//* This macro is unusual, in that it has NO parameters.  
//* 
//* - It gleans all of the needed information from data gathered in the
//*   sermonSeries() macro.
//*   
//* - This is significant in that it is pulling the needed information from
//*   FireWithin's existing internal representation of the sermon series!
//*   As a result, there is no additional maintenance procedures required to
//*   generate this rather unique table!
//*   
//* - The one caveat, that is enforced within the macro, is the page that
//*   invokes this macro must be placed after the Old/New Testaments (in the
//*   toc.md), because that is where the knowledge base is gathered (via the
//*   sermonSeries() macro).
//* 
//* Parms: NONE
//* 
//* Custom Tag:
//*   M{ summarizeSermonSeries() }M
//* 
//* Replaced With:
//*   <table> ... snip snip ... </table>
//*-----------------------------------------------------------------------------

function summarizeSermonSeries() {
  // validation support
  const self       = `summarizeSermonSeries(...)`;
  const checkIt = check.prefix(`${self} [in page: ${forPage}] violation: `);

  // verify that _bookSermonSeries has content (if not it is because Sermon Series has moved above Bible Books in TOC)
  checkIt(_bookSermonSeries.length > _bookSermonSeriesBASELINE, `NO Sermon Series data has been collected.  The Sermon Series TOC must be registered AFTER Bible Books in TOC.md`);

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // sort our knowlege-base chronologically by date
  const sortedSeries = [..._bookSermonSeries].sort((a, b) => a.id.localeCompare(b.id));

  // NOTE: Regarding a responsive table that adjusts to cell-phones:
  //       - the single table coded here, simply clips off the last two columns
  //         (Duration & Archived) when real estate is tight.  
  //       - this is pretty much what I was planning on doing in a responsive reaction.
  //       - THEREFORE, I just punted and genned this one table :-)

  // table header is injected multiple times when year changes
  var tableHeader = `
<tr>
 <th rowspan="2">YYYY</th>
 <th colspan="2">Series</th>
 <th rowspan="2">Duration</th>
 <th rowspan="2">Archived</th>
</tr>
<tr>
 <th>Sundays</th>
 <th>Mid Week</th>
</tr>`;

  var runningYear = `YYYY`; // ... keeps track of current running year in our processing

  // start our table
  content += `<table class="sermon-history"><tbody>`;

  // identify the current Sunday/MidWeek sermonSeries entry
  let curSundayEntry  = undefined;
  let curMidWeekEntry = undefined;
  sortedSeries.forEach( (sermonSeries) => {
    if (sermonSeries.sundays) {
      curSundayEntry = sermonSeries;
    }
    else {
      curMidWeekEntry = sermonSeries;
    }
  });

  // enumerate each table entry
  sortedSeries.forEach( (sermonSeries) => {

    const id            = sermonSeries.id;    // 'YYYYMMDD'
    const year          = `${id.slice(0,4)}`; // 'YYYY'
    const formattedDate = `${id.slice(4,6)}/${id.slice(6,8)}/${id.slice(0,4)}`; // 'MM/DD/YYYY'

    const sundays       = sermonSeries.sundays; // mutually exclusive
    const midWeek       = !sundays;

    const archived      = sermonSeries.archived;

    const book          = sermonSeries.book; // e.g. 'Matthew' or '1Corinthians'
    const bookLabel     = book.replace(/^([123])/, '$1 '); // ... space between the number and book - e.g. '3 John'
    var   bookHoverText = `Go to the FireWithin ${bookLabel} page`;
    if (archived) {
      bookHoverText += ` (although this series has been archived)`; // add additional detail for archived entries
    }
    var   bookLink      = `<a title="${bookHoverText}" href="${book}.html">${bookLabel}</a>`
    if (archived) {
      bookLink = `<s>${bookLink}</s>`; // visually strike-out entries that have been archived
    }
    if (sermonSeries === curSundayEntry || sermonSeries === curMidWeekEntry) {
      bookLink = `<r>${bookLink}</r>`; // visually color current series in red
    }

    // generate header when year changes
    if (runningYear !== year) {
      // inject year in header
      tableHeader = tableHeader.replace(runningYear, year);
      runningYear = year;
      content += tableHeader;
    }

    // generate the table row for this sermonSeries
    content += `
<tr>
  <td>${formattedDate}</td>
  <td>${sundays ? bookLink : ''}</td>
  <td>${midWeek ? bookLink : ''}</td>
  <td>${(sermonSeries.weeks < 10 ? '&nbsp;' : '') + sermonSeries.weeks + (sermonSeries.weeks === 1 ? ' wk' : ' wks')}</td>
  <td>${archived ? 'archived' : ''}</td>
</tr>
    `;
  });

  // close out our table
  content += `</tbody></table>`;

  // that's all folks :-)
  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;
  return content;
}


//*-----------------------------------------------------------------------------
//* memorizeVerse(namedParams)
//* 
//* Inject the html to render a scripture verse to memorize, including
//* all the controls (completion checkbox, verse link, translation
//* selector, verse text, and audio playback controls).
//* 
//* Parms:
//*   - namedParams: a comprehensive structure that describes all aspects of the memory verse.
//*                  Please refer to the README for details.
//* 
//* Custom Tag: TODO: eventually this will be a P{ tag ... KJB: NOT SURE THIS IS TRUE
//*   M{ memorizeVerse(`{ ton-of-options-see-README }`) }M
//* 
//* Replaced With:
//*   <div data-memory-verse="luk.9.23-24" id="luk_9_23-24"> ... container (used as top-level entry, linkable by TOC)
//*     distinguishing visual section break (horizontal line)
//*     <p>
//*       completed checkbox
//*       verse link
//*       translation selector
//*     </p>
//*     <!-- many translation divs (under data-memory-verse div) ... only ONE visible at a time -->
//*     <div class="indent" data-memory-verse-translation="NLT" style="display: none;">`; ... NLT: sample translation
//*       verse text
//*       audio playback controls
//*     </div>
//*     ... snip snip: more translation divs
//*   </div>
//*-----------------------------------------------------------------------------
function memorizeVerse(namedParams={}) {

  // parameter validation
  const self       = `memorizeVerse(...)`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... verify we are using named parameters
  checkParam(isPlainObject(namedParams), `uses named parameters (check the API)`);
  // extract each parameter
  const {ref:scriptRef, label, context, text, ...unknownNamedArgs} = namedParams;

  // ... ref
  checkParam(scriptRef,           'ref is required');
  checkParam(isString(scriptRef), 'ref must be a string (the scripture reference code [YouVersion format])');
  // ... must be alpha numeric with "." and "-"
  checkParam(/^[a-zA-Z0-9.-]+$/.test(scriptRef), `ref ('${scriptRef}') is NOT a valid YouVersion format (it can only contain alpha numeric characters, with a '.' and '-' ... EX: 'luk.9.23-24')`);

  // our internal "sanitized" scriptRef (translating "." <--> "_") making it suitable to be used in DB and DOM ids
  const scriptRefSanitized = scriptRef.replace(/\./g, "_");

  // ... label
  checkParam(label,           'label is required');
  checkParam(isString(label), 'label must be a string (the scripture label)');

  // ... context (optional)
  if (context) {
    checkParam(isString(context), 'context (when supplied) must be a string (a short context of the scripture)');
  }

  // ... text
  checkParam(text,                'text object is required');
  checkParam(isPlainObject(text), 'text must be an object object with scripture text for given translations (the object keys)');

  // ... unrecognized named parameter
  const unknownArgKeys = Object.keys(unknownNamedArgs);
  checkParam(unknownArgKeys.length === 0,  `unrecognized named parameter(s): ${unknownArgKeys}`);
  // ... unrecognized positional parameter
  //     NOTE:  When defaulting entire struct, arguments.length is 0
  //     ISSUE: In our specific customTag case, our eval() [above] will return the last arg of positional params
  //            so we never get this error ... RATHER the last positional param is picked up as the namedParams :-(
  //            PUNT ON THIS - not all that big of a deal
  checkParam(arguments.length <= 1, `unrecognized positional parameters (only named parameters may be specified) ... ${arguments.length} positional parameters were found`);

  // extract -and- validate individual translation keys (each key is the translation)
  const textKeys = Object.keys(text);

  // ... at minimum, must have one scripture text
  checkParam(textKeys.length > 0, `at least one translation scripture text must be supplied ... ex: text: { NLT: '... scripture text here' }`);

  // ... a DEFAULT translation (for this memory verse) can optionally be defined BY specifing by a "*" suffix
  //     NOTE: When NO DEFAULT is is specified
  //           - We fallback to FireWithin "Bible Translation" Settings (at runtime)
  //             NOTE: If the run-time setting is NOT included
  //                   in THIS Memory Verse, we use the FIRST Translation
  //                   defined in THIS definition (i.e. here)
  //                   ... done at runtime (in fw.js - syncUIMemoryVerseTranslation())
  let defaultTranslation = '';

  // ... validate the supplied translations (the textKeys) -AND- resolve the defaultTranslation (ending with a '*')
  const translationKeys = textKeys.map(key => {

    if (key.endsWith("*")) { // entry ending with '*' represents the defaultTranslation
      // prune the ending '*'
      key = key.slice(0, -1);
      // retain the defaultTranslation, after insuring multiple defaults ARE NOT defined
      checkParam(defaultTranslation === '', `you may only specify ONE default translation (by suffixing the text object key with a "*" ... you have multiple in: ${textKeys}`);
      defaultTranslation = key;
      // morph the key/value pair in text[] array to the real key (without the * default semantics)
      text[key] = text[`${key}*`]
    }

    // ... the translationKey must be a well known supported value
    checkParam(_bibleTranslations.includes(key), `text.${key} is NOT a valid translation. Supported translations are: ${_bibleTranslations}`);

    // ... the text entry must be supplied as a string
    const scriptureText = text[key];
    checkParam(scriptureText,           `the text.${key} value must be supplied`);
    checkParam(isString(scriptureText), `the text.${key} value must be a string (the scripture text for a given translation`);

    // continue iteration
    return key;
  });

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // starting container (used as top-level entry, linkable by TOC)
  // NOTE: TOC links to this top-level item generates obsecure gitbook theme.js error (reading property of undefined (invoking split())
  //       - I have seen this before
  //       - unsure what it is, but I can't seem to fix
  //       - just live with it :-(
  content += `<div id="${scriptRefSanitized}" data-memory-verse="${scriptRef}" data-default-translation="${defaultTranslation}">`;

  // distinguishing visual section break (horizontal line) - solid grey centered (auto) 70% wide with rounded corners
  content += `<hr style="height: 9px; background-color: #616a6b; border: none; width: 70%; margin: 20px auto; border-radius: 5px;">`;

  // expose the context, when supplied (a short context of the scripture)
  if (context) {
    content += `<p class="indent" style="text-align: center;"><i>${context}</i></p>`;
  }

  // scripture paragraph
  content += `<p>`;

  // completed checkbox
  content += completedCheckBox(`verseMemorized-${scriptRefSanitized}`); // ... added "verseMemorized-" prefix, so as to NOT conflict with top-level ID

  // verse link
  // NOTE 1: We do NOT use bibleLink(ref) because THIS link is NOT controlled by the 
  //         dynamic behavior of bible translations directed from global user settings
  //         RATHER it is a specific translation
  // NOTE 2: The link href parameter is set at run-time (see: syncUIMemoryVerseTranslation() in fw.js)
  content += `&nbsp;&nbsp;<a href="#" target="_blank" style="font-size: 18px; font-weight: bold;">${label}</a>`;
  
  // translation selector
  // ... keep center/not in sync with <audio> ... centered inline: style="justify-content: center;"  (HACK: add data-style= to disable it)
  content += `<p class="indent radio-memory-verse-translation" style="justify-content: center;" data-script-ref-sanitized="${scriptRefSanitized}">`;
  translationKeys.forEach(translationKey => {
    // demark the default translation text in redish ALL THE TIME (LightCoral - a color that is visible in all contexts)
    const defaultStyle = translationKey === defaultTranslation ? 'style="color: LightCoral !important;"' : '';
    // we use `name="NLT"` to make it unique, insuring single selection for GIVEN verse 
    // ... suspect we can use this, and eliminate data-script-ref-sanitized in containing div (above)
    content += `<label><input type="radio" name="${scriptRefSanitized}" value="${translationKey}"  onchange="fw.handleMemoryVerseTranslationChange(event)"><span ${defaultStyle}>${translationKey}</span></label>`;
  });
  content += `</p>`;

  // generate all our translation divs
  // ... keep center/not in sync with translation selector ... centered inline: style="display: block; margin: 0 auto;" (HACK: add data-style= to disable it)
  content += `<!-- many translation divs (under memory-verse div) ... only ONE visible at a time -->`;
  translationKeys.forEach(translationKey => {
    content += `<div class="indent" data-memory-verse-translation="${translationKey}">`;
    content +=   `<blockquote><p style="font-size: 1.4em; font-weight: bold; font-style: italic;">${text[translationKey]}</p></blockquote>`; // verse text ... 1.4em - 40% larger than it's parent element
    content += `</div>`;
  });

  // our custom audio control buttons that tap into the one-and-only <audio>
  content += `<div class="audio-controls">`;
  content += `  <button class="audio-button" title="Play"  onclick="fw.audio_play('${scriptRef}')">▶️</button>`;
  content += `  <button class="audio-button" title="Pause" onclick="fw.audio_pause()">⏸</button>`;
  content += `  <span class="audio-label" id="verseRef">${label.split(' (')[0]}</span>`; // ... from: 'Luke 9:23-24 (Discipleship)' ... remove the category: 'Luke 9:23-24'
  content += `  <button class="audio-button" title="Volume Down" onclick="fw.audio_volumeDown()">🔉</button>`;
  content += `  <button class="audio-button" title="Volume Up"   onclick="fw.audio_volumeUp()">🔊</button>`;
  content += `</div>`;

  // ending container
  content += `</div>`;

  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;
  return content;
}



//*-----------------------------------------------------------------------------
//* toc(namedParams)
//* 
//* A Table of Contents (TOC) generator.
//* 
//* Parms:
//*   - namedParams: a comprehensive structure that describes the complete TOC.
//*                  Please refer to the README for details.
//* 
//* Custom Tag: 
//*   ... see README
//* 
//* Replaced With:
//*   ... see README
//*-----------------------------------------------------------------------------
function toc(namedParams={}) {

  // parameter validation
  const self       = `toc(...)`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... verify we are using named parameters
  checkParam(isPlainObject(namedParams), `uses named parameters (check the API)`);
  // extract each parameter
  // ... NOTE: currently we only have one param (entries), but this outer structure will support potential future directives
  const {entries, ...unknownNamedArgs} = namedParams;

  // ... entries
  checkParam(entries,          'entries is required');
  checkParam(isArray(entries), `entries must an array of objects (TOC entries)`);
  checkParam(entries.length>0, `entries array must have at least one entry`);

  // ... unrecognized named parameter
  const unknownArgKeys = Object.keys(unknownNamedArgs);
  checkParam(unknownArgKeys.length === 0,  `unrecognized named parameter(s): ${unknownArgKeys}`);
  // ... unrecognized positional parameter
  //     NOTE:  When defaulting entire struct, arguments.length is 0
  //     ISSUE: In our specific customTag case, our eval() [above] will return the last arg of positional params
  //            so we never get this error ... RATHER the last positional param is picked up as the namedParams :-(
  //            PUNT ON THIS - not all that big of a deal
  checkParam(arguments.length <= 1, `unrecognized positional parameters (only named parameters may be specified) ... ${arguments.length} positional parameters were found`);

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // our outer container
  content += `<div class="indent">`;

  // our opening TOC table (aligning various elements)
  content += `<table class="MV-TOC">
  <tbody>
    <!-- pseudo header -->
    <tr>
      <td></td>
      <td>&#x2714;</td>  <!-- unicode check -->
      <td>&#x1F508;</td> <!-- unicode speaker -->
    </tr>
  `;

  // iterrate over each entry, expanding it's content
  entries.forEach( (entry, indx) => {

    // validate entry
    // ... must be an object
    checkParam(isPlainObject(entry), `entry number ${indx+1} is invalid ... all entries must be plain objects`);
    // ... label
    checkParam(entry.label,           `entry number ${indx+1} is invalid ... label prop is required`);
    checkParam(isString(entry.label), `entry number ${indx+1} is invalid ... label prop must be a string (the TOC label)`);
    // ... indent
    if (entry.indent) {
      checkParam(isBoolean(entry.indent), `entry number ${indx+1} is invalid ... indent prop (when supplied) must be a boolean (should the content be indented?) DEFAULT: false)`);
    }

    const indentClass = entry.indent ? `class="indent"` : ``;

    // process "general" TOC entry (with `href` property)
    if (entry.href) {
      content += `<tr>`;

      // further validate object
      // ... href
      // ... href
      checkParam(isString(entry.href), `entry number ${indx+1} is invalid ... href prop must be a string (the href link)`);

      content += `
      <td ${indentClass}>
        <ul>
          <li>
            <a href="${entry.href}">${entry.label}</a>
          </li>
        </ul>
      </td>
      `;
      content += `<td></td>`;
      content += `<td></td>`;
      
      content += `</tr>`;
    }

    // process "scripture" TOC entry (with `ref` property)
    else if (entry.ref) {

      // further validate object
      // ... ref
      checkParam(isString(entry.ref), `entry number ${indx+1} is invalid ... ref prop must be a string (the scripture reference code [YouVersion format])`);
      // ... must be alpha numeric with "." and "-"
      checkParam(/^[a-zA-Z0-9.-]+$/.test(entry.ref), `entry number ${indx+1} is invalid ... ref ('${entry.ref}') is NOT a valid YouVersion format (it can only contain alpha numeric characters, with a '.' and '-' ... EX: 'luk.9.23-24')`);

      // our internal "sanitized" entry.ref (translating "." <--> "_") making it suitable to be used in DB and DOM ids
      const scriptRefSanitized = entry.ref.replace(/\./g, "_");

      content += `<tr>`;

      content += `
      <td ${indentClass}>
        <ul>
          <li>
            <a href="#${scriptRefSanitized}">${entry.label}</a>
          </li>
        </ul>
      </td>
      `;
      
      content += `<td>`;
      content += completedCheckBox(`verseMemorized-${scriptRefSanitized}`);
      content += `</td>`;
      
      content += `<td>`;
      content += completedCheckBox(`audioPlay_${scriptRefSanitized}##class="audio-play"`)
      content += `</td>`;

      content += `</tr>`;
    }

    // invalid entry
    else {
      checkParam(false, `entry number ${indx+1} was NOT recognized ... must either have a 'href' or 'ref' property`);
    }

  });


  // close our TOC table
  content += `</tbody></table>`;

  // close our outer container
  content += `</div>`;

  // that's all folks
  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;
  return content;
}


//*-----------------------------------------------------------------------------
//* collapsibleSection(namedParams)
//* 
//* Inject the html to render a Collapsible Section.
//* 
//* Parms:
//*   - namedParams: a comprehensive structure that describes all aspects of the Collapsible Section.
//*                  Please refer to the README for details.
//* 
//* Custom Tag:
//*   P{ collapsibleSection(`{ several-options-see-README }`) }P
//*   ... authored content USING markdown
//*   P{ collapsibleSectionEnd() }P
//* 
//* Replaced With:
//*   <div id="{id}" data-initial-expansion="{initialExpansion}">
//*     <span class="collapsible-toggle" onclick="fw.toggleSection('{id}')">
//*         <span class="collapsible-arrow">▶</span> {label}
//*     </span>
//*     <div class="collapsible-content indent">`;
//*   ... authored content USING markdown
//*   </div> ... supplied by collapsibleSectionEnd() macro
//*   
//*-----------------------------------------------------------------------------
function collapsibleSection(namedParams={}) {

  // parameter validation
  const self       = `collapsibleSection(...)`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... verify we are using named parameters
  checkParam(isPlainObject(namedParams), `uses named parameters (check the API)`);
  // extract each parameter
  const {id, label, indent=true, initialExpansion='open', ...unknownNamedArgs} = namedParams;

  // ... id
  checkParam(id,           'id is required');
  checkParam(isString(id), 'id must be a string (the unique identifier for this section)');
  
  // ... label (optional)
  if (label) {
    checkParam(isString(label), 'label (when supplied) must be a string (the label serving as the expand/collapse control)');
  }

  // ... indent
  checkParam(isBoolean(indent), 'indent (when supplied) must be a boolean (should the content be indented?) DEFAULT: true');
  
  // ... initialExpansion
  checkParam(isString(initialExpansion), `initialExpansion (when supplied) must be a string (Initial state on "first use" [before persistence has been defined]) DEFAULT: 'open'`);
  checkParam(['open', 'close'].includes(initialExpansion), `initialExpansion (when supplied) must either be 'open' or 'close' (Initial state on "first use" [before persistence has been defined]) DEFAULT: 'open'`);

  // ... unrecognized named parameter
  const unknownArgKeys = Object.keys(unknownNamedArgs);
  checkParam(unknownArgKeys.length === 0,  `unrecognized named parameter(s): ${unknownArgKeys}`);
  // ... unrecognized positional parameter
  //     NOTE:  When defaulting entire struct, arguments.length is 0
  //     ISSUE: In our specific customTag case, our eval() [above] will return the last arg of positional params
  //            so we never get this error ... RATHER the last positional param is picked up as the namedParams :-(
  //            PUNT ON THIS - not all that big of a deal
  checkParam(arguments.length <= 1, `unrecognized positional parameters (only named parameters may be specified) ... ${arguments.length} positional parameters were found`);

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // the outer container for the collapsable section
  content += `<div id="${id}" data-initial-expansion="${initialExpansion}">`;

  // the expand/collapse control ... when supplied
  if (label) {
    content += `<div title="Toggle Section Visibility (automatically saved)" class="collapsible-toggle" onclick="fw.toggleSection('${id}')">`;
    content += `<span class="collapsible-arrow">▶</span> ${label}`;
    content += `</div>`;
  }

  // the collapsable container ... NOTE: NOT closed (requires user to subsequently supply: collapsibleSectionEnd() macro)
  const indentCSS = indent ? 'indent' : '';
  content += `<div class="collapsible-content ${indentCSS}">`;

  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;
//console.log(`***INFO*** collapsibleSection() emitting following html:\n\n` + content + `\n\nTHAT IS ALL`);
  return content;
}

// ending macro for collapsibleSection()
function collapsibleSectionEnd() {
  const self    = `collapsibleSectionEnd(...)`;
  const diag    = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let   content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;
  content += `</div></div>`;
  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;
  return content;
}


//*-----------------------------------------------------------------------------
//* inject(content)
//* 
//* Inject the supplied content in the page.
//* 
//* This is tag is very specialized.  It is useful in "post" processing HTML
//* (e.g. `P{ inject(...) }P`), to inject html containers to a large section
//*  of markdown, without disrupting MarkDown process.  If you inject these
//*  html directly in the markdown, mardown will stop interpreting anything 
//*  in that section.
//* 
//* NOTE: A "post" process requires the user to use a single tick (') for it's 
//*       string parameter ... see: "String Literals in "post" Processing" (above).
//* 
//* Example:
//* 
//*   - Without inject:
//*       <div id="whatever">
//*         Markdown interpretion **is disabled** _within an html block_ :-(
//*       </div>
//* 
//*   - WITH inject:
//*       P{ inject('<div id="whatever">') }P
//*         Can **continue** to _use_ MarkDown!
//*       P{ inject('</div>') }P
//* 
//* NOTE: The internals of this implementation is ONLY KNOWN to operate correctly 
//*       by placing this custom tag on it's own dedicated markdown paragraph/line.
//*       - This is because the post-processer has to remove the extrainous paragraph
//*         wrappers injected by the pre-processed MarkDown (e.g. <p>...</p>).
//*       - This allows us to introduce html fragments, surrounding a section of content.
//*       - The implementation of this is very crude (see: "extraneous paragraph tags" note above), 
//*         ... and is the reason it needs to be on a seperate line!
//* 
//* Parms:
//*   - content: The content to inject.
//* 
//* Custom Tag:
//*   P{ inject('<div id="123">') }P
//* 
//* Replaced With:
//*   <div id="123">
//*-----------------------------------------------------------------------------
function inject(content) {

  // parameter validation
  const tick       = isString(content) ? "'" : "";
  const self       = `inject(${tick}${content}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... content
  checkParam(content,           'content is required');
  checkParam(isString(content), `content must be a string (the content to inject)`);

  // expand our customTag as follows
  // NOTE: Regarding `diag`, in this case we have to be carful, as any html content is 
  //       interpreted as such in the `diag` insertion.
  //       - We could  "protect" this content and prevent it from rendering as actual html
  //       - We opted for a more simple ... just show: inject(see-embedded-html-comment)
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: inject(see-embedded-html-comment)</mark>` : '';
  return `${diag}
<!-- START Custom Tag: ${self} -->
${content}

<!-- END Custom Tag: ${self} -->
`;
}


//*-----------------------------------------------------------------------------
//* userName()
//* 
//* Inject the html that will dynamically reflect the userName of the active user.
//* 
//* Parms:
//*   NONE
//* 
//* Custom Tag:
//*   M{ userName() }M
//* 
//* Replaced With:
//*   <b data-fw-user-name>sync-name</b>
//*-----------------------------------------------------------------------------
function userName(arg) {

  // parameter validation
  const tick       = isString(arg) ? "`" : "";
  const self       = `userName(${tick}${arg}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... arg
  checkParam(!arg, 'NO argument is expected');

  // ... devise our html to inject
  const html = '<b data-fw-user-name>sync-name</b>';

  // expand our customTag as follows
  // NOTE: For customTags used in table processing, the diag/comments are JUST TOO MUCH!
  //       We simplify:
  //       - No HTML comment
  //       - diag: UN ... for userName
  // NOTE: To avoid problems intermizing MarkDown and HTML, we just in-line our insertion (i.e. NO cr/lf).
  const diag = config.revealCustomTags ? `<mark>UN</mark>` : '';
  return `${diag}${html}`;
}


//*-----------------------------------------------------------------------------
//* userEmail()
//* 
//* Inject the html that will dynamically reflect the userEmail of the active user.
//* 
//* Parms:
//*   NONE
//* 
//* Custom Tag:
//*   M{ userEmail() }M
//* 
//* Replaced With:
//*   <b data-fw-user-email>sync-email</b>
//*-----------------------------------------------------------------------------
function userEmail(arg) {

  // parameter validation
  const tick       = isString(arg) ? "`" : "";
  const self       = `userEmail(${tick}${arg}${tick})`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... arg
  checkParam(!arg, 'NO argument is expected');

  // ... devise our html to inject
  const html = '<b data-fw-user-email>sync-email</b>';

  // expand our customTag as follows
  // NOTE: For customTags used in table processing, the diag/comments are JUST TOO MUCH!
  //       We simplify:
  //       - No HTML comment
  //       - diag: UP ... for userEmail
  // NOTE: To avoid problems intermizing MarkDown and HTML, we just in-line our insertion (i.e. NO cr/lf).
  const diag = config.revealCustomTags ? `<mark>UP</mark>` : '';
  return `${diag}${html}`;
}


//*-----------------------------------------------------------------------------
//* injectSyncNote(ctx)
//* 
//* Inject a state synchronization note, that will dynamically change, based on
//* whether the user is signed-in or signed-out.
//* 
//* SO KOOL: This custom tag generates:
//*          - BOTH: post macros (that control note dynamics)
//*          - AND: markdown (for the note itself)
//* 
//* Parms:
//*   - ctx - The contextual variation of the note
//*           ... either: 'settings'
//*           ... or:     'completed checks'
//* 
//* Custom Tag:
//*   M{ injectSyncNote(`completed checks`) }M
//* 
//* Replaced With:
//*   P{ inject('<div id="state-sync-note-signed-out">') }P
//*     ... signed-out note WITH markdown AND ctx param
//*   P{ inject('</div><div id="state-sync-note-signed-in">') }P
//*     ... signed-in note WITH markdown AND ctx param
//*   P{ inject('</div>') }P
//*-----------------------------------------------------------------------------
function injectSyncNote(ctx) {

  // parameter validation
  const self       = `injectSyncNote('${ctx}')`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);
  // ... ctx
  checkParam(ctx,           'ctx is required');
  checkParam(isString(ctx), 'ctx must be a string (the context of the note)');

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  return `${diag}
<!-- START Custom Tag: ${self} -->

P{ inject('<div id="state-sync-note-signed-out">') }P

> **Please Note** that because you are a "Guest" user, these ${ctx}
> are retained on your local device.  That means they will not follow
> you when you use multiple devices _(say a laptop and a cell
> phone)_. In other words, it's really the state of the device you are
> using.
> 
> You can overcome this limitation by **establishing a Fire Within user
> account**.  When you do this, your state is maintained in the cloud,
> and **automatically syncs across all devices** _(which are signed-in to
> the same account)_.
> 
> For more information on this topic, go to the {{book.UserAccount}} section
> of the {{book.Settings}} page.

P{ inject('</div><div id="state-sync-note-signed-in">') }P

> **Please Note** that because you have signed-in to the Fire Within site, these ${ctx}
> will **automatically sync to all of your devices**  _(that are signed-in to
> the same account)_ ... **life is good!**.

P{ inject('</div>') }P

<!-- END Custom Tag: ${self} -->
`;
}


//*-----------------------------------------------------------------------------
//* devoGHStart(namedParams)
//* 
//* Inject the HTML content to render the first part of a Daily Devotion
//* by Gary Hamrick (of Cornerstone Chapel).  This uses a pre-defined
//* content/style which is repeated in the CornerStone context/style.
//* 
//* This macro renders everything up to the Devotion content - which will
//* employ standard MarkDown.
//* 
//* Becauses this macro will leave HTML constructs open (for indentation
//* purposes), the macro should be used through the Post Process Tag
//* (`P{`), followed by the devotional content (in markdown), and end
//* with the [devoGHEnd()] macro which will close out all HTML constructs.
//* 
//* Parms:
//*   - namedParams: a comprehensive structure that describes all aspects of the Daily Devotional.
//*                  Please refer to the README for details.
//* 
//* Custom Tag:
//*   M{ devoGHStart(`{ ton-of-options-see-README }`) }M
//* 
//* Replaced With:
//*   ALL STARTING CONTENT of the devotional page
//*   ... with an OPEN `<div class="indent">` construct
//*   ... ready for the devotional context (in markdown)
//*-----------------------------------------------------------------------------
function devoGHStart(namedParams={}) {

  // parameter validation
  const self       = `devoGHStart(...)`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... verify we are using named parameters
  checkParam(isPlainObject(namedParams), `uses named parameters (check the API)`);
  // extract each parameter
  const {
    publicationDate,
    topic,
    subTopic,
    verse,
    verseRef,
    devoTranslation,
    devoTranslationText,
    relatedSermon,
    ...unknownNamedArgs
  } = namedParams;

  // ... DEPRECATED
  checkParam(false, 'This macro has been deprecated and should NOT be used!');

  // ... publicationDate
  checkParam(publicationDate,           'publicationDate is required');
  checkParam(isString(publicationDate), `publicationDate must be a string: 'Day mm/dd/yyyy'`);
  // ... must be of this format: `Day mm/dd/yyyy`
  checkParam(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{2}\/\d{2}\/\d{4}$/.test(publicationDate), `publicationDate ('${publicationDate}') is NOT a valid format: 'Day mm/dd/yyyy' ... EX: 'Sat 02/28/2026')`);

  // ... topic
  checkParam(topic,                         'topic is required');
  checkParam(isString(topic),               'topic must be a string (the devotion topic)');

  // ... subTopic
  checkParam(subTopic,                      'subTopic is required');
  checkParam(isString(subTopic),            'subTopic must be a string (the devotion sub-topic)');

  // ... verse
  checkParam(verse,                         'verse is required');
  checkParam(isString(verse),               'verse must be a string (the verse label - EX: `Luke 17:28-30`)');

  // ... verseRef
  checkParam(verseRef,                      'verseRef is required');
  checkParam(isString(verseRef),            'verseRef must be a string (the verse YouVersion reference code - EX: `luk.17.28-30`');

  // ... devoTranslation
  checkParam(devoTranslation,               'devoTranslation is required');
  checkParam(isString(devoTranslation),     'devoTranslation must be a string (the YouVersion translation used in the devotion - EX: `NKJV`');

  // ... devoTranslationText
  checkParam(devoTranslationText,           'devoTranslationText is required');
  checkParam(isString(devoTranslationText), 'devoTranslationText must be a string (the translation text displayed in the devotion)');

  // ... relatedSermon (optional)
  if (relatedSermon) {
    checkParam(isString(relatedSermon), 'relatedSermon must be a string (the devotions related sermon, EX: "sermonId##sermonLinkRef##bibleLinkRef")');
    // split out the sermonLinkRef/bibleLinkRef
    [devoSermonId, devoSermonLinkRef, devoSermonBibleLinkRef] = relatedSermon.split('##'); // NOTE: global scope (there is NO `let`) - for communication to subsequent macro - devoGHEnd()
    // ... devoSermonLinkRef is required
    checkParam(devoSermonLinkRef, `devoSermonLinkRef is required IN param relatedSermon: '${relatedSermon}'`);
    // NAH PUNT: pre-validate by using the ultimate code (executed in subsequent function), so as to better correlate user errors to this directive
    // ... see:     sermonLink() - really only has rudimentary validation of string, 
    //              bibleLink()  - rudementary validaiton of string -PLUS- second part (title) supplied (after the @@)
    //                             ... shows up as a bibleLink error
  }
  else {
    // clear the global state when NOT supplied for this devo (since it is optional)
    // ... otherwize we would have this devotional related sermon for all subsequent devotions :-)
    devoSermonId            = '';
    devoSermonLinkRef       = '';
    devoSermonBibleLinkRef  = '';
  }

  // ... unrecognized named parameter
  const unknownArgKeys = Object.keys(unknownNamedArgs);
  checkParam(unknownArgKeys.length === 0,  `unrecognized named parameter(s): ${unknownArgKeys}`);
  // ... unrecognized positional parameter
  //     NOTE:  When defaulting entire struct, arguments.length is 0
  //     ISSUE: In our specific customTag case, our eval() [above] will return the last arg of positional params
  //            so we never get this error ... RATHER the last positional param is picked up as the namedParams :-(
  //            PUNT ON THIS - not all that big of a deal
  checkParam(arguments.length <= 1, `unrecognized positional parameters (only named parameters may be specified) ... ${arguments.length} positional parameters were found`);

  // extract our devoKey & pageUp link
  const [, datePortion] = publicationDate.split(" ");
  const [mm, dd, yyyy]  = datePortion.split("/");
  const devoKey         = `devo${yyyy}${mm}${dd}`;
  const devoPageUpLink  = `/devo${yyyy}.md`;

  // extract our devo verse related vars & devoBookLink
  const verseCode     = verseRef.split('.')[0];            // ex: '1sa', given '1sam.2.2-5'
  const verseBook     = scriptureCrossRef[verseCode].book; // ex: '1Samuel'
  const verseBookName = scriptureCrossRef[verseCode].name; // ex: '1 Samuel'
  const devoBookLink = `/${verseBook}.md#devotions-by-the-book`;

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // ### Your Daily Devotion
  // ... our starting header
  // ... diminish this (i.e. NOT <h3>), allowing it the devotion topic to stand out more
  //content += `<h3 id="a-daily-devotion">Your Daily Devotion</h3>\n\n`;
  content += `<b id="a-daily-devotion">Your Daily Devotion</b>\n\n`;

  // our parent page-up linkw (needed because the full daily devo is NOT visible in the Left-Nav bar
  // ... NOTE: `↰ Book` link is color coded consistent to the bibleLink() book ref
  devoBookControls = `<p class="right-link"><a title="Go to ALL ${yyyy} Daily Devotions" href="${devoPageUpLink}">↰ Devo</a> / <a title="Go to Devotions 'by the book' (for ${verseBookName})" href="${devoBookLink}"><span style="color:#ff00bf;">↰ ${verseBookName}</span></a></p>\n\n`;
  content += devoBookControls;

  // open indentation directive
  content += `<div class="indent">\n\n`;

  // from Gary Hamrick
  // ... responsive for phone
  content += `<p><em><strong>from Gary Hamrick <span class="phone-inline"><br></span> ... Senior Pastor of <a href="https://cornerstonechapel.net/" target="_blank">Cornerstone Chapel</a></strong></em><br/>`;

  // the completion checkbox for this devo
  // ... M{ completedCheckBox(`devo20260228@@ Sat 02/28/2026`) }M
  content += 'for ' + completedCheckBox(`${devoKey}@@ ${publicationDate}</p>\n\n`);

  // close indentation directive
  content += `</div>\n\n`;

  // #### Faithful in the Days of the Son of Man
  // ... the header containing our devotion topic
  // ... <h2> instead of <h4> - making this devotion topic to stand out more
  content += `<h2 id="devotion-topic">${topic}</h2>\n\n`;

  // open indentation directive
  content += `<div class="indent">\n\n`;

  // our devotion subTopic
  content += `<p class="ellipsis-wrap">... ${subTopic}</p>\n\n`;

  // our devotion scripture reference
  content += bibleLink(`${verseRef}@@${verse}@@${devoTranslation}`) + '\n';
  content += `<div class="indent">\n`;
  content += `  <p><em>${devoTranslationText}</em></p>\n`;
  content += `</div>\n\n`;

  // close indentation directive
  content += `</div>\n\n`;

  // #### Devotion
  content += `<h4 id="devotion">Devotion:</h4>\n\n`;

  // open indentation directive
  // ... CRITICAL: this is left open to allow Markdown content to follow
  content += `<div class="indent">\n\n`;

  // diagnostic comment
  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;

  // that's all folks!
  return content;
}

// quick hack ... these links are retained in our global context to communicate between two macros (devoGHStart()/devoGHEnd()/devoGHClose())
let devoBookControls        = ''; // ... the up-links for both `↰ Devo / ↰ Book`
let devoSermonId            = ''; // ... the devotion's related sermon: sermonId - completion checkbox ID: (optional)
let devoSermonLinkRef       = ''; // ... the devotion's related sermon: sermonLinkRef (optional)
let devoSermonBibleLinkRef  = ''; // ... the devotion's related sermon: bibleLinkRef  (optional)


//*-----------------------------------------------------------------------------
//* devoGHEnd(prayer)
//* 
//* Continue injection of the second part of our Daily Devotion.
//* 
//* This macro injects the HTML that 
//* - closes out the devotion content,
//* - injects a prayer,
//* - and starts the "Digging Deeper" section (with an optional related sermon)
//* 
//* The content is left open (for indentation purposes) to allow additional
//* "Digging Deeper" content.  For this reason, it should be used through the
//* Post Process Tag (`P{`), followed by the additional "Digging Deeper" content
//* (in markdown), and end with the `devoGHClose()` macro which will close out all 
//* HTML constructs.
//* 
//* Custom Tag:
//*   M{ devoGHEnd(`prayer content here`) }M
//* 
//* Replaced With:
//*   ALL ENDING CONTENT of the devotional page
//*-----------------------------------------------------------------------------
function devoGHEnd(prayer) {

  // parameter validation
  const self       = `devoGHEnd(...)`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... DEPRECATED
  checkParam(false, 'This macro has been deprecated and should NOT be used!');

  // ... prayer
  checkParam(prayer,           'prayer is required');
  checkParam(isString(prayer), `prayer must be a string (the prayer to close out the devotion)`);

  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // close indentation directive FROM devoGHStart()
  content += `</div>\n\n`;

  // ### Prayer:
  // ... our Prayer header
  content += `<h4 id="prayer">Prayer:</h4>\n\n`;

  // open indentation directive
  content += `<div class="indent">\n\n`;

  // inject the prayer
  content += `<p>${prayer}</p>\n\n`;

  // close indentation directive
  content += `</div>\n\n`;

  // the devotion's related sermon, if any (optional)
  if (devoSermonLinkRef) {
    // ### Related Sermon:
    content += `<h4 id="related-sermon">Related Sermon:</h4>\n\n`;

    // start our simple list
    //  - matches well with the other Digging Deeper sections
    //  - and if in the future, we support multiple sermons, we are all set for presentation
    content += `<ul><li>`;

    // inject the devotion's related sermon completion checkbox, if any (optional)
    if (devoSermonId) {
      content += `${completedCheckBox(devoSermonId)} `;
    }

    // inject the devotion's related sermon link
    content += sermonLink(devoSermonLinkRef);

    // inject the devotion's related sermon scripture link, if any (optional)
    if (devoSermonBibleLinkRef) {
      content += `<span class="phone-inline"><br/></span> ... ${bibleLink(devoSermonBibleLinkRef)}`;
    }

    // wrap up list
    content += `</li></ul>`;
  }

  // ### Digging Deeper:
  // ... our Digging Deeper header
  content += `<h4 id="prayer">Digging Deeper:</h4>\n\n`;

  // open indentation directive
  content += `<div class="indent">\n\n`;
  
  // NOTE: Leave the "Digging Deeper" indentation open (for additional markdown content)
  // ... i.e. DO NOT close the indentation directive

  // diagnostic comment
  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;

  // that's all folks!
  return content;
}


//*-----------------------------------------------------------------------------
//* devoGHClose()
//* 
//* Inject the HTML content that closes out the Daily Devotion.
//* 
//* This macro should be used with the Post Process Tag (`P{`), just like the 
//* `devoGHStart()` and `devoGHEnd()` macros.
//* 
//* Custom Tag:
//*   M{ devoGHClose() }M
//* 
//* Replaced With:
//*   ALL ENDING CONTENT of the devotional page
//*-----------------------------------------------------------------------------
function devoGHClose() {
  const self = `devoGHClose()`;

  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // close indentation directive FROM devoGHEnd()
  content += `</div>\n\n`;

  // our parent page-up link (needed because the full daily devo is NOT visible in the Left-Nav bar
  // ... NOTE: quick hack ... we retained devoBookControls from our devoGHStart() macro
  content += devoBookControls;

  // diagnostic comment
  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;

  // that's all folks!
  return content;
}


//*-----------------------------------------------------------------------------
//* devoGHSeries(namedParams)
//* 
//* A comprehensive and responsive table generator for our Daily Devotion TOC entries.
//* 
//* Parms:
//*   - namedParams: a comprehensive structure that describes necessary aspects of our Daily Devotionals.
//*                  Please refer to the README for details.
//* 
//* Custom Tag:
//*   M{ devoGHSeries(`{ ton-of-options-see-README }`) }M
//* 
//* Replaced With:
//*   <table> ... TOC devotion entries ... snip snip ... </table>
//*-----------------------------------------------------------------------------
function devoGHSeries(namedParams={}) {

  // parameter validation
  const self       = `devoGHSeries(...)`;
  const checkParam = check.prefix(`${self} [in page: ${forPage}] parameter violation: `);

  // ... DEPRECATED
  checkParam(false, 'This macro has been deprecated and should NOT be used!');

  // ... verify we are using named parameters
  checkParam(isPlainObject(namedParams), `uses named parameters (check the API)`);
  // extract each parameter
  const {entries, layout='DEVO', collapsibleSectionID='', ...unknownNamedArgs} = namedParams;

  // ... entries
  checkParam(entries,          'entries is required');
  checkParam(isArray(entries), `entries must an array of devotion entries`);
  checkParam(entries.length>0, `entries array must have at least one entry`);

  // ... layout
  checkParam(layout,                            'layout must either be supplied, or allowed to default');
  checkParam(isString(layout),                  'layout (when supplied) must be a string ("DEVO/BTB") ... DEFAULT: "DEVO"');
  checkParam(['DEVO', 'BTB'].includes(layout),  `layout (when supplied) must be one of the following ('DEVO/BTB'), NOT: '${layout}'`);

  // ... collapsibleSectionID
  checkParam(isString(collapsibleSectionID), `collapsibleSectionID (when supplied) must be a string - the unique id of the collapsibleSectionID, NOT: ${collapsibleSectionID}`);
  if (collapsibleSectionID) {
    checkParam(layout === 'BTB', `collapsibleSectionID is only supported for 'BTB' layouts`);
  }

  // ... unrecognized named parameter
  const unknownArgKeys = Object.keys(unknownNamedArgs);
  checkParam(unknownArgKeys.length === 0,  `unrecognized named parameter(s): ${unknownArgKeys}`);
  // ... unrecognized positional parameter
  //     NOTE:  When defaulting entire struct, arguments.length is 0
  //     ISSUE: In our specific customTag case, our eval() [above] will return the last arg of positional params
  //            so we never get this error ... RATHER the last positional param is picked up as the namedParams :-(
  //            PUNT ON THIS - not all that big of a deal
  checkParam(arguments.length <= 1, `unrecognized positional parameters (only named parameters may be specified) ... ${arguments.length} positional parameters were found`);

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // generate the collapsibleSection start (when requested)
  if (collapsibleSectionID) {
    content += collapsibleSection({
      id:     collapsibleSectionID,
      label:  'Devotions',
      indent: false,
      initialExpansion: 'open',
    });
  }

  // generate the devotional series table (reflexivly supporting both phone/desktop)
  ['phone', 'desktop'].forEach( (cssClass) => {
    content += expandDevoGHSeries(layout, entries, checkParam, cssClass);
  });

  // generate the collapsibleSection end (when requested)
  if (collapsibleSectionID) {
    content += collapsibleSectionEnd();
  }

  content += `\n\n<!-- END Custom Tag: ${self} -->\n`;
  return content;
}

// internal helper: expand the entire <table> for the supplied entries
function expandDevoGHSeries(layout, entries, checkParam, styleClass) {

  //console.log(`XX expandDevoGHSeries() ... layout: '${layout}'`);

  let content = ``;

  // open our html container (responsively styled to device size)
  content += `<div class="${styleClass}"><table>`;

  // iterrate over each entry, expanding it's content
  entries.forEach( (entry, indx) => {
    content += expandDevoGHEntry(layout, entry, checkParam, styleClass);
  });

  // close our html container
  content += `</table></div>`; // ... close container

  // beam me up Scotty :-)
  return content;
}

// internal helper: expand the <tr>/<td> items for the supplied entry
function expandDevoGHEntry(layout, entry, checkParam, styleClass) { // styleClass: 'phone'/'desktop'

  // parameter validation
  const self       = `expandDevoGHEntry(...)`;

  const vertical = styleClass === 'phone';

  // validate our entry (the entry is from our client)
  // ... must be an object
  checkParam(isPlainObject(entry), `entry must be an object`);
  // extract each entry property
  const {
    publicationDate,
    topic,
    verse,
    verseRef,
    btbContext='',
    ...unknownNamedArgs
  } = entry;

  // ... publicationDate
  checkParam(publicationDate,           'publicationDate is required');
  checkParam(isString(publicationDate), `publicationDate must be a string: 'Day mm/dd/yyyy'`);
  // ... must be of this format: `Day mm/dd/yyyy`
  checkParam(/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat) \d{2}\/\d{2}\/\d{4}$/.test(publicationDate), `publicationDate ('${publicationDate}') is NOT a valid format: 'Day mm/dd/yyyy' ... EX: 'Sat 02/28/2026')`);

  // ... topic
  checkParam(topic,              'topic is required');
  checkParam(isString(topic),    'topic must be a string (the devotion topic)');

  // ... verse
  checkParam(verse,              'verse is required');
  checkParam(isString(verse),    'verse must be a string (the verse label - EX: `Luke 17:28-30`)');

  // ... verseRef
  checkParam(verseRef,           'verseRef is required');
  checkParam(isString(verseRef), 'verseRef must be a string (the verse YouVersion reference code - EX: `luk.17.28-30`');

  // ... btbContext
  let btbContextDirective = 'FromDevoContent';
  let btbContextScripture = '';
  let btbContextText      = '';
  if (btbContext) {
    checkParam(isString(btbContext), `btbContext (when supplied) must be a string, NOT: ${btbContext}`);
    [btbContextDirective, btbContextScripture, btbContextText] = btbContext.split('##');
  }
  checkParam(['FromDevoSermon', 'FromDevoContent'].includes(btbContextDirective), `BTB {directive} (when supplied) must be one of the following ('FromDevoSermon/FromDevoContent'), NOT: '${btbContextDirective}'`);
  // CONSIDER: validating that `btbContextScripture` is a different book than `verseRef` ... technically we would render this, but seems innappropriate ... kinda hard

  // extract our devoKey
  const [, datePortion] = publicationDate.split(" ");
  const [mm, dd, yyyy]  = datePortion.split("/");
  const devoKey         = `devo${yyyy}${mm}${dd}`;

  // expand our customTag as follows
  // CRITICAL NOTE: The END html comment (below), STOPS all subsequent markdown interpretation
  //                UNLESS the cr/lf is placed BEFORE IT!
  //                ... I have NO IDEA WHY :-(
  //                ... BOTTOM LINE: KEEP the cr/lf in place!
  const diag = config.revealCustomTags ? `<mark>Custom Tag: ${self}</mark>` : '';
  let content = ``;
  // NOTE: We NIX this diagnostic ALLOWING our table structure to behave properly 
  //       I suspect we can do this ... just never tried
  // content += `${diag}\n<!-- START Custom Tag: ${self} -->\n`;

  // spawn the different layouts
  // ... what we have to display
  //     layout:              'BTB/SERMON/DEVO'
  //     publicationDate:     'Thu 06/04/2026'
  //     topic:               'Faithful Unto Death'
  //     verse:               'Acts 7:55'
  //     verseRef:            'act.7.55'
  //     btbContext:          '' OR 'btbContextDirective##btbContextScripture##btbContextText'
  //     btbContextDirective: 'FromDevoSermon/FromDevoContent'
  //     btbContextScripture: 'luk.16.19-31##Luke 16:19-31'
  //     btbContextText:      'Life After Death'
  // ... what we can do with tables
  //       content += `<tr>`; // ... start table row
  //       content += `<td>`; // ... start table col
  //       content += lineBreakOnSignificant(xyz) ...
  //       content += vertical ? `<br/>` : `</td><td>`; // a vertical layout uses a simple line-feed (within the same cell)

  if (layout === 'BTB') { // "by the book" entry

    let promotedVerse     = bibleLink(`${verseRef}@@${verse}`);
    let additionalContext = '';

    // "by the book" entry promotes slightly different info
    if (btbContext) {
      // ... the scripture from the btbContext
      promotedVerse = bibleLink(btbContextScripture); // ... promote the verse from our additional context

      // ... additional text (either context-text or related sermon-title)
//    additionalContext += `<br/>`; // ... this is conditional (with the <div> injection (below)
      additionalContext += btbContextDirective === 'FromDevoSermon' ? `<i>from devotion sermon:</i>` : `<i>from devotion content:</i>`;
      additionalContext += `<br/>${btbContextText}`;
    }

    // ... our table row
    content += `<tr>`;

    // ... first column
    //     NOTE: the div checkbox-indent class indents subsequent lines, for the single column cell-phone rendition
    content += `<td><div class="checkbox-indent">`;
    // TRACK Open Divs: Cell Phone: open, Desktop: open

    // Our Scripture Reference
    content += promotedVerse;

    // ... responsive design 
    if (vertical) { // ... line-breaks for cell phone
      content += `<br/>`;
    }
    else { // ... second column for laptop
      content += `</div></td><td><div class="checkbox-indent">`;
    }
    // TRACK Open Divs: Cell Phone: open, Desktop: open

    // Completion Checkbox WITH Publication Date
    content += completedCheckBox(devoKey);

    // Devotion Link
    content += ` <a title="Go to this devotion" href="${devoKey}.html">${topic}</a>`;

    // ... responsive design
    if (vertical) { // ... Additional Context HAS additional indentation for cell-phone
      content += `</div><div style="padding-left: 40px;">`; // ... we close out the checkbox-indent <div> and open a new <div> doubling it's indentation
    }
    else { // ... Additional Context HAS extra table column for desktop
      content += `</div></td><td>`;
    }
    // TRACK Open Divs: Cell Phone: open, Desktop: none

    // Additional Context (from btbContext)
    content += additionalContext;

    // ... responsive design
    if (vertical) { // ... close out additional indentation for cell-phone
      content += `</div>`;
    }
    // TRACK Open Divs: Cell Phone: none, Desktop: none

    // ... close out our open table column
    content += `</td>`;
    
    // ... close out our table row
    content += `</tr>`;
  }

  else if (layout === 'SERMON') { // a SERMON entry (used internally - see NOTE below)

    // NOTE: this layout is used INTERNALLY by sermonSeries.relatedDevotions macro
    //       - BECAUSE this routine has all knowledge of the devotion `entry`
    //       - In this context, we are NOT generating a table entry,
    //       - rather a simple structure embedded in the sermonSeries
    //         EXAMPLE: "Related Devotion: The Lord Who Hears"

    // provide a distinct visual seperator
    content += `Related Devotion: `;

    // our devotion scripture reference
    // >>> TOO MUCH (leave out)
    //? const devoVerseLink = bibleLink(`${verseRef}@@${verse}`);
    //? content += `${devoVerseLink}\n`;

    // >>> NOT NEEDED, since next section removed
    //? content += `<span class="desktop-inline"> • </span>\n`; // ... responsive '•' seperator for desktop
    //? content += `<span class="phone-inline"><br/></span>\n`; // ... responsive cr/lf for phone

    // the devotion TOC link
    content += `<a title="Go to this devotion" href="${devoKey}.html">${topic}</a>`;

    // >>> NOT NEEDED, since next section removed
    //? content += `<span class="phone-inline"><br/></span>\n`; // ... responsive cr/lf for phone
    //? content += `<span class="desktop-inline"> • </span>\n`; // ... responsive '•' seperator for desktop

    // the completion checkbox for this devo
    // ... M{ completedCheckBox(`devo20260228@@ Sat 02/28/2026`) }M
    // >>> TOO MUCH (leave out)
    //? content += completedCheckBox(`${devoKey}@@ ${publicationDate}`); // NOTE: We OMIT ending cr/lf ALLOWING our contained markdown list to behave properly
  }

  else { // our main DEVO entry (layout === 'DEVO') ... the MAIN devo TOC (ex: devo2026.md)

    // ... our table row
    //     NOTE: we gen a unique id of our DOM structure being reflexively displayed
    //           ... this allows our fw.goToMyNextDevotion() to operate properly
    content += `<tr id="${devoKey}-${styleClass}">`; // styleClass: 'phone'/'desktop'

    // ... first column
    //     NOTE: the div checkbox-indent class indents subsequent lines, for the single column cell-phone rendition
    content += `<td><div class="checkbox-indent">`;

    // Completion Checkbox WITH Publication Date
    content += completedCheckBox(`${devoKey}@@ ${publicationDate}`);

    // ... OPTIONAL second column -or- line break ... reflexive design
    content += vertical ? `<br/>` : `</div></td><td><div>`;

    // Devotion Link
    content += ` <a title="Go to this devotion" href="${devoKey}.html">${topic}</a>`;

    // ... OPTIONAL third column -or- line break ... reflexive design
    content += vertical ? `<br/>` : `</div></td><td><div>`;

    // Devotion Scripture Reference
    content += bibleLink(`${verseRef}@@${verse}`);

    // ... close out our open table column
    content += `</div></td>`;
    
    // ... close out our table row
    content += `</tr>`;
  }

  // diagnostic comment
  // NOTE: We NIX this diagnostic ALLOWING our contained markdown list to behave properly
  // content += `\n\n<!-- END Custom Tag: ${self} -->\n`;

  // that's all folks!
  return content;
}
