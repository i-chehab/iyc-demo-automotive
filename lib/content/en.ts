import type { SiteContent } from "./types";

export const en: SiteContent = {
  nav: {
    label: "Primary",
    menu: "Menu",
    close: "Close menu",
    configureCta: "Configure",
    home: "Home",
    models: "Models",
    arc01: "ARC-01",
    studies: "Design studies",
    configure: "Configurator",
    design: "Design",
    technology: "Technology",
    stories: "Journal",
    studio: "Studio",
    showroom: "Showroom",
  },
  breadcrumb: "Breadcrumb",
  renderNote: "Computer render of the digital study model — not a photograph",
  editorialNote: "AI-generated concept image — not a photograph, not an exact render of ARC-01, not client work",
  drawingNote: "Sketch-stage line drawing — no model or vehicle exists",
  readMore: "Read",
  footer: {
    explore: "Explore",
    brand: "Ostrel",
    contact: "Contact",
    external: "IYC — iyc.global",
    externalNote: "Opens in a new tab",
    noindex: "Concept demo. Not indexed by search engines.",
  },
  notFound: {
    title: "This page isn't part of the study.",
    body: "The address may be mistyped, or the page may have moved.",
    home: "Back to the homepage",
  },

  home: {
    meta: {
      title: "Ostrel ARC-01 — One continuous line · IYC concept demo",
      description:
        "ARC-01 is a two-seat coupé study by Ostrel Form Studio, a fictional design studio. Explore the design, the materials and the live 3D configurator. An IYC concept demo.",
    },
    kicker: "Ostrel Form Studio · Concept N°01",
    headline: "One continuous line, from nose to tail.",
    lede: "A two-seat coupé study drawn as a single line and finished in five paints, three wheels and three metals. Explore the design, or configure it live in your browser.",
    explore: "Explore ARC-01",
    configure: "Configure",
    heroAlt:
      "ARC-01 in Chalk white with titanium Vane wheels, front three-quarter view in a dark gallery, a thin horizontal light slot glowing on the wall behind it.",
    coverAlt:
      "AI-generated concept image of a pale silver four-door car with a full-width front light bar, in a dark gallery with a warm horizontal light slot on the wall. It is not the modelled ARC-01.",
    intro: {
      kicker: "The studio",
      title: "We draw with restraint, then let the light do the rest.",
      body: "Ostrel is a design studio that works on one idea at a time. ARC-01 is the first: a coupé reduced to a single shoulder line, a low glasshouse and a light signature you only notice when it is switched on. Everything you see here was made from that one line.",
    },
    range: { kicker: "The range", title: "One concept. Two studies on the drawing board.", all: "See all models" },
    design: {
      kicker: "Design",
      title: "Proportion first. Ornament never.",
      body: "A long dash from the front axle to the cowl, a cabin pushed rearward, and a tail cut flat so the line ends cleanly. The decisions behind ARC-01 are few, and each one is visible from the side.",
      cta: "The design approach",
      imageAlt: "ARC-01 side profile in Basalt grey with Monolith wheels on a pale cyclorama.",
    },
    configureBand: {
      kicker: "Configurator",
      title: "Make it yours, on the real model.",
      body: "Every option is rendered live on the same geometry as the images on this site. Orbit it, frame it from six camera positions, switch the light, then share the exact configuration as a link.",
      cta: "Open the configurator",
      imageAlt: "ARC-01 from the rear three-quarter in Oxide red with bronze Lattice wheels, its rear light bar lit in a dusk-blue hall.",
      stats: [
        { n: "5", label: "Paints" },
        { n: "3", label: "Wheel studies" },
        { n: "3", label: "Metal finishes" },
        { n: "3", label: "Lighting modes" },
        { n: "6", label: "Camera views" },
      ],
    },
    technology: {
      kicker: "Technology",
      title: "Built from code. Rendered as you watch.",
      body: "ARC-01 has no engine and no battery: it is a design study. Its technology is the way it is made and shown — a body generated from seven profile lines, a single 2 MB model file, and materials finished in your browser.",
      cta: "How it is made",
      points: ["Procedural geometry, no scans", "One model file, named parts", "Live physically based materials", "Works without WebGL"],
    },
    stories: { kicker: "Journal", title: "Notes from the studio.", all: "All journal entries" },
    visit: {
      studio: {
        kicker: "Studio",
        title: "A fictional studio with a real method.",
        body: "Who Ostrel is, how it works, and the things it refuses to do.",
        cta: "About the studio",
      },
      showroom: {
        kicker: "Showroom",
        title: "The showroom is wherever you open it.",
        body: "No dealers, no test drives, no orders. Bring your configuration and talk to the people who built it.",
        cta: "Visit the showroom",
      },
    },
  },

  models: {
    meta: {
      title: "Models — ARC-01 and design studies · Ostrel · IYC concept demo",
      description:
        "The Ostrel range: the ARC-01 coupé study with its interactive 3D configurator, and two sketch-stage design studies. Fictional concepts, not vehicles for sale.",
    },
    kicker: "Models",
    title: "The range",
    lede: "One concept you can explore in depth, and two sketch-stage studies that test where the ARC line could go next. None of them is a vehicle for sale.",
    arc01: {
      tag: "Flagship concept",
      name: "ARC—01",
      type: "Two-seat coupé study",
      status: "Interactive 3D model · renders · drawings",
      body: "A single shoulder line from nose to tail, a frameless glasshouse and a horizontal light signature. Five paints, three wheel studies, three metal finishes.",
      explore: "Explore ARC-01",
      configure: "Configure",
      imageAlt: "ARC-01 front three-quarter in Fjord teal with graphite Vane wheels on a pale studio floor.",
    },
    studiesTitle: "Design studies",
    studiesBody: "Two proportion studies derived from the ARC-01 line. They exist as line drawings only — no surface model, no renders and no specifications.",
    studiesCta: "Read the studies",
    matrix: {
      title: "What exists for each model",
      caption: "What has been made for each Ostrel concept",
      cols: ["3D model", "Configurator", "Renders", "Drawings"],
      rows: [
        { name: "ARC-01", cells: ["Yes", "Yes", "Yes", "Yes"] },
        { name: "Study 02 · Longline", cells: ["No", "No", "No", "Side elevation"] },
        { name: "Study 03 · Fieldline", cells: ["No", "No", "No", "Side elevation"] },
      ],
    },
  },

  arc01: {
    meta: {
      title: "ARC-01 — Two-seat coupé study · Ostrel · IYC concept demo",
      description:
        "Gallery, design story, materials and illustrative proportions of ARC-01, a fictional concept coupé by Ostrel Form Studio. Configure it live in 3D.",
    },
    kicker: "Concept N°01",
    type: "Two-seat coupé study",
    lede: "ARC-01 is drawn as one line. It dips through the door, lifts over the rear wheel and ends at a flat tail, so every volume grows out of the same stroke.",
    heroAlt: "ARC-01 in Fjord teal with graphite Vane wheels, front three-quarter view on a pale cyclorama floor.",
    configure: "Configure ARC-01",
    toGallery: "View the gallery",
    gallery: {
      kicker: "Gallery",
      title: "Exterior",
      prev: "Previous image",
      next: "Next image",
      open: "View full screen",
      close: "Close",
      of: "of",
      items: [
        { image: "front-three-quarter", alt: "Front three-quarter view in Fjord teal with graphite Vane wheels on a pale studio floor.", caption: "Fjord · Graphite · Vane" },
        { image: "rear-three-quarter", alt: "Rear three-quarter view in Oxide red with bronze Lattice wheels at dusk, the rear light bar lit.", caption: "Oxide · Bronze · Lattice · Dusk" },
        { image: "side-profile", alt: "Side profile in Basalt grey with Monolith wheels against a pale cyclorama.", caption: "Basalt · Graphite · Monolith" },
        { image: "wheel-detail", alt: "Close-up of the front Lattice wheel in bronze on Sand paint, with the ventilated disc and caliper behind the spokes.", caption: "Lattice wheel · Bronze" },
        { image: "detail-light", alt: "Close-up of the nose in Fjord teal in a dark room, the white light line lit across the front.", caption: "Front light line · Night" },
        { image: "detail-shoulder", alt: "The rear haunch and shoulder line in Oxide red, seen low from behind in a dark gallery.", caption: "Shoulder line · Oxide" },
        { image: "campaign-hero", alt: "Chalk white ARC-01 in a dark gallery with a horizontal light slot on the wall.", caption: "Chalk · Titanium · Vane" },
        {
          image: "editorial-front-three-quarter",
          alt: "AI-generated concept image: front three-quarter view of a pale silver four-door car with a full-width front light bar and multi-blade wheels, in a dark gallery with warm vertical light slots.",
          caption: "AI-generated concept · Front three-quarter · not the modelled ARC-01",
          editorial: true,
        },
        {
          image: "editorial-rear-three-quarter",
          alt: "AI-generated concept image: rear three-quarter view of the same pale silver four-door car, its full-width red rear light bar lit, in a dark gallery.",
          caption: "AI-generated concept · Rear three-quarter · not the modelled ARC-01",
          editorial: true,
        },
      ],
      editorialFlag: "AI-generated concept",
      editorialNote:
        "Images marked “AI-generated concept” are not photographs, exact renders or client work. They show a four-door body, multi-blade wheels and a pale silver paint that differ from the modelled two-seat ARC-01, and they match no configuration you can select.",
    },
    story: {
      kicker: "Design story",
      title: "Four decisions, one silhouette.",
      lede: "Each decision is small. Together they are the whole car.",
      chapters: [
        {
          title: "One line",
          body: "A single shoulder crease runs from the nose to the tail lamp. It dips through the door and lifts over the rear haunch, so the volume over each axle grows out of the same line instead of being added on.",
          cta: "See the profile",
          search: "?view=profile",
        },
        {
          title: "A real glasshouse",
          body: "A raked windshield, frameless side glass ringed by a thin metal surround, and a fastback rear screen sit under a body-colour roof. The surround carries the trim finish.",
          cta: "See it from above",
          search: "?view=top",
        },
        {
          title: "Three wheel studies",
          body: "Monolith, Vane and Lattice explore the same envelope three ways: closed, swept and open. All three share one hub and barrel, so the change is pure surface.",
          cta: "Look at the wheel",
          search: "?view=wheel",
        },
        {
          title: "Light signature",
          body: "Front and rear, light is a single horizontal bar that follows the body surface from edge to edge. Switch to night to see it on.",
          cta: "See it at night",
          search: "?light=night&view=front",
        },
      ],
    },
    materials: {
      kicker: "Materials",
      title: "Five paints, three metals.",
      body: "Paints are deep and quiet: two metallics, a solid white, a teal and one matte mineral. The metal finish is shared by every bright part — window surrounds, handles, wheels and calipers — so the car only ever wears one metal at a time.",
      imageAlt: "Five curved paint sample panels in Basalt, Chalk, Oxide, Fjord and Sand, with graphite, bronze and titanium metal bars in front of them.",
      paintsTitle: "Paint",
      trimsTitle: "Metal finish",
      wheelsTitle: "Wheel studies",
      lightsTitle: "Lighting modes",
      tryIt: "Try it",
    },
    dimensions: {
      kicker: "Proportions",
      title: "Illustrative dimensions",
      note: "Measured from the digital study model to describe its proportions. Not a vehicle specification: ARC-01 has no production, homologation or performance data.",
      plateAlt: "Plan view of ARC-01 showing the body outline, glasshouse and the four wheel positions.",
    },
    cabin: {
      title: "What about the cabin?",
      body: "ARC-01 was developed as an exterior form. No interior has been designed or modelled, so this site shows none — the dark glass is honest about that.",
    },
    next: {
      title: "Now make it yours.",
      body: "Every paint, wheel, metal and light shown on this page is one click away in the configurator.",
      cta: "Open the configurator",
      story: "Read: Drawing ARC-01 in one line",
    },
  },

  studies: {
    meta: {
      title: "Design studies — Longline and Fieldline · Ostrel · IYC concept demo",
      description:
        "Two sketch-stage proportion studies derived from the ARC-01 line: a long-tail grand tourer and a shooting brake. Line drawings only, no vehicles.",
    },
    kicker: "Design studies",
    title: "Where could the line go next?",
    lede: "A studio learns as much from the cars it does not build. These two studies stretch and reshape the ARC-01 side elevation to test how far the single line can travel.",
    honesty:
      "Both studies are sketch-stage line drawings, derived directly from the ARC-01 elevation. There is no 3D model, no render and no specification for either. The dashed line in each drawing is ARC-01, for comparison.",
    changesTitle: "What changes in the drawing",
    questionTitle: "The question",
    openTitle: "Still open",
    legend: { study: "Study", arc: "ARC-01 (dashed)" },
    items: [
      {
        id: "longline",
        code: "Study 02",
        name: "Longline",
        type: "Long-tail grand tourer",
        status: "Sketch stage · side elevation only",
        drawing: "/drawings/study-02-longline.svg",
        drawingAlt: "Side elevation of Study 02 Longline drawn over a dashed ARC-01 outline: a longer wheelbase and a much longer, lower tail.",
        intro: "Longline keeps the ARC-01 nose and asks what happens when the tail is given room. The rear overhang grows, the roof falls more slowly, and the shoulder line has further to travel before it ends.",
        question: "Can one line carry a longer car without losing its tension?",
        changes: [
          "Wheelbase drawn 120 mm longer than ARC-01",
          "Rear overhang drawn 350 mm longer",
          "Tail lowered slightly so the roof falls more gently",
        ],
        open: ["Whether a second row would fit at all", "How the light bar wraps a longer tail"],
      },
      {
        id: "fieldline",
        code: "Study 03",
        name: "Fieldline",
        type: "Shooting-brake roofline",
        status: "Sketch stage · side elevation only",
        drawing: "/drawings/study-03-fieldline.svg",
        drawingAlt: "Side elevation of Study 03 Fieldline drawn over a dashed ARC-01 outline: the same body with the roof carried much further back before it drops.",
        intro: "Fieldline keeps the ARC-01 body below the shoulder and changes only the roof. Instead of falling away behind the doors, the roof is carried back almost level before a short, steep drop to the tail.",
        question: "Does the line survive a practical roof?",
        changes: [
          "Roof carried rearward almost level, up to 160 mm higher at the tail",
          "Rear screen shortened and steepened",
          "Body below the shoulder unchanged from ARC-01",
        ],
        open: ["Side-glass graphics behind the door", "Whether the flat Kamm tail still reads as one line"],
      },
    ],
    back: "Back to the range",
  },

  configure: {
    meta: {
      title: "Configure ARC-01 — live 3D configurator · Ostrel · IYC concept demo",
      description:
        "Configure ARC-01 in real time: five paints, three wheel studies, three metal finishes, three lighting modes and six camera views. Share your configuration as a link.",
    },
    showroom: "Take it to the showroom",
    looks: {
      kicker: "Curated looks",
      title: "Start from a studio look.",
      lede: "Three close-ups rendered offline from the same model. Each one loads its configuration and camera into the configurator above.",
    },
    closer: { kicker: "Look closer", title: "Frame the design decisions." },
  },

  design: {
    meta: {
      title: "Design — Proportion first · Ostrel ARC-01 · IYC concept demo",
      description:
        "The design approach behind ARC-01: one continuous shoulder line, quiet surfaces, an honest light signature and a single metal finish. With drawings and illustrative proportions.",
    },
    kicker: "Design",
    title: "Proportion first. Ornament never.",
    lede: "ARC-01 is an exercise in leaving things out. No vents that do nothing, no chrome for its own sake, no surface that doesn't serve the line.",
    heroAlt: "The rear haunch and shoulder line of ARC-01 in Oxide red, low in a dark gallery.",
    principles: {
      kicker: "Principles",
      title: "Four rules the studio draws by.",
      items: [
        { title: "One line", body: "Every volume grows from a single shoulder line. If a surface needs its own idea, it doesn't belong on the car." },
        { title: "Quiet surfaces", body: "Large, slightly crowned panels that hold reflections without breaking them. The light should run, not stutter." },
        { title: "Honest light", body: "Lamps are a line on the body, not a face. Switched off, they disappear into the surface." },
        { title: "Metal as punctuation", body: "One metal finish for every bright part, so the eye reads them as a set, never as decoration." },
      ],
    },
    elevation: {
      kicker: "Elevation",
      title: "Drawn once, used everywhere.",
      body: "This side elevation is computed from the same script that builds the 3D model. The drawing, the renders and the live configurator all share one set of lines.",
    },
    decisions: { kicker: "Decisions", title: "Four decisions, one silhouette." },
    palette: {
      kicker: "Colour and material",
      title: "Five paints chosen for the line.",
      body: "Dark metallics trace the shoulder with long reflections; Chalk shows the shadow under it; matte Sand removes the reflections altogether and leaves only form. Graphite, bronze and titanium change the car's temperature without changing its shape.",
      imageAlt: "Curved paint sample panels in the five ARC-01 paints with three metal sample bars in front.",
    },
    proportions: {
      kicker: "Proportions",
      title: "Low, wide and long in the dash.",
      body: "A long dash-to-axle distance and a cabin set well back give the car its stance. The figures describe the digital study model only.",
    },
  },

  technology: {
    meta: {
      title: "Technology — Built from code · Ostrel ARC-01 · IYC concept demo",
      description:
        "How ARC-01 is made and shown: procedural geometry, a single named-part 3D model, real-time physically based materials, offline renders and an accessible, lightweight viewer.",
    },
    kicker: "Technology",
    title: "Built from code. Rendered as you watch.",
    lede: "The technology of a design study is the way it is made and shown. Here is how ARC-01 goes from a few lines of code to a car you can turn in your hand.",
    honesty:
      "ARC-01 has no powertrain, battery, range or performance figures. It is a design study, and the studio does not invent numbers it cannot stand behind.",
    imageAlt: "Close-up of the ARC-01 nose in Fjord teal at night, the light line glowing across the front.",
    sections: [
      {
        title: "Procedural geometry",
        body: "Seven feature lines — floor, sill, widest line, shoulder crease, beltline, roof rail and centreline — run the length of the car. A Python script in Blender samples a cross-section between them every few centimetres and stitches the body together. No scans, purchased models or reference blueprints.",
      },
      {
        title: "One file, named parts",
        body: "The script exports a single model file: one body mesh with named paint, glass, trim and lamp materials, and four wheels that each carry all three rim studies. Those names are the contract the configurator uses to re-finish the car.",
      },
      {
        title: "Materials finished live",
        body: "Paint, metal and light are applied in the browser with physically based materials — a clear-coated metallic, a solid, a matte. The reflections come from studio, dusk and night environments generated in code, not from photographs.",
      },
      {
        title: "Renders from the same geometry",
        body: "The stills on this site are offline Cycles renders of the exact model file the configurator loads, lit in procedural rooms. They are computer renders, and every caption says so.",
      },
      {
        title: "Open to every visitor",
        body: "The viewer works with a keyboard, describes the current view in words, respects reduced-motion settings and falls back to a still image with every option still working when WebGL isn't available.",
      },
      {
        title: "Light by design",
        body: "Pages are static and readable before any 3D arrives. The 3D engine and model load only on the configurator, only when the stage scrolls into view, and frames render only when something changes.",
      },
    ],
    facts: {
      title: "In numbers",
      items: [
        { k: "Model file", v: "2.0 MB (about 0.9 MB compressed)" },
        { k: "Triangles incl. wheel instances", v: "166,660" },
        { k: "Named materials", v: "11" },
        { k: "Rim studies per wheel", v: "3" },
        { k: "Camera presets", v: "6" },
        { k: "Third-party runtime requests", v: "0" },
      ],
    },
    pipeline: {
      title: "From line to living room",
      steps: ["Profile curves", "Body sections", "Exact wheel arches", "Glass, seams and trim", "Wheels and brakes", "One model file", "Live materials in your browser"],
    },
    cta: { title: "See it working.", body: "Every claim on this page can be checked in the configurator.", label: "Open the configurator" },
  },

  studio: {
    meta: {
      title: "Studio — Ostrel Form Studio · IYC concept demo",
      description:
        "Ostrel Form Studio is a fictional automotive design studio created by IYC. Its method, its principles and the things it refuses to do.",
    },
    kicker: "Studio",
    title: "A fictional studio with a real method.",
    lede: "Ostrel Form Studio works on one idea at a time and follows it all the way: from a line on paper, to code, to a model you can turn in your browser.",
    disclosure:
      "Ostrel is fictional. It was created by IYC to demonstrate interactive 3D product experiences. It has no founders, factory, history or customers, and this site does not pretend otherwise.",
    manifesto: {
      title: "What the studio believes",
      paragraphs: [
        "A car is read from fifty metres before it is read from five. So the studio starts with the silhouette and refuses to move on until the side view works with every detail removed.",
        "Detail comes last and has to earn its place. A lamp is a line. A handle sits flush. A mirror becomes a camera on a blade. The metal finish is chosen once and shared by every bright part.",
        "And the work should be shown honestly: on the real model, in light that could exist, with captions that say what you are looking at.",
      ],
    },
    method: {
      title: "How the studio works",
      steps: [
        { title: "Draw the line", body: "One shoulder line and a handful of profile curves define the car before any surface exists." },
        { title: "Build it in code", body: "The surfaces are generated from those curves, so changing a line changes the whole car consistently." },
        { title: "Light it honestly", body: "Renders use procedural studio, dusk and night rooms, the same moods the live viewer offers." },
        { title: "Put it in your hands", body: "The finished model goes online as an interactive configurator anyone can open." },
      ],
    },
    refuse: {
      title: "What the studio won't do",
      items: [
        "Invent performance, range, safety or price figures",
        "Borrow the look, badge or name of a real manufacturer",
        "Present renders as photographs",
        "Collect your personal data",
      ],
    },
    imageAlt: "ARC-01 side profile in Basalt grey on a pale cyclorama.",
    links: { design: "The design approach", technology: "How it is made", showroom: "Visit the showroom" },
  },

  stories: {
    meta: {
      title: "Journal — Notes from the studio · Ostrel · IYC concept demo",
      description: "Editorial notes from Ostrel Form Studio on drawing ARC-01 in one line and on light as a signature.",
    },
    kicker: "Journal",
    title: "Notes from the studio.",
    lede: "Longer reads on the decisions behind ARC-01.",
    by: "Ostrel Form Studio",
    more: "More from the journal",
    items: [
      {
        slug: "one-line",
        number: "Journal N°01",
        title: "Drawing ARC-01 in one line",
        dek: "Why a coupé was reduced to a single shoulder crease — and what had to be given up to keep it.",
        readTime: "4 min read",
        hero: "side-profile",
        heroAlt: "ARC-01 side profile in Basalt grey with Monolith wheels on a pale cyclorama.",
        heroCaption: "Basalt · Graphite · Monolith — side profile",
        blocks: [
          { type: "p", text: "Most cars are drawn as a stack of ideas: a nose, a shoulder, a hip, a tail, each with its own lines. ARC-01 started from the opposite instruction — draw the car once, and let everything else be a consequence." },
          { type: "h", text: "Seven lines, one stroke" },
          { type: "p", text: "The body is defined by seven feature lines that run the full length of the car: the floor, the sill, the widest point, the shoulder crease, the beltline, the roof rail and the centreline. Of these, only the shoulder is meant to be seen. The others exist so the shoulder has something to stand on." },
          { type: "p", text: "Because the surface is generated between those lines rather than modelled by hand, a crease cannot drift. It lands on the same column of the mesh from the nose to the tail. When the shoulder dips through the door, the whole side follows it; when it lifts over the rear wheel, the haunch grows out of it instead of being added on." },
          { type: "quote", text: "If a surface needs its own idea, it doesn't belong on the car." },
          { type: "figure", image: "detail-shoulder", alt: "The rear haunch and shoulder line in Oxide red, seen low from behind in a dark gallery.", caption: "The shoulder lifting over the rear wheel" },
          { type: "h", text: "What had to go" },
          { type: "p", text: "A single line is unforgiving. There is no rear wing, because a wing would be a second idea. There are no door mirrors: a slim camera on a blade keeps the glasshouse clean. The tail is cut flat — a Kamm tail with a narrow fillet — so the line can end decisively rather than trail off." },
          { type: "p", text: "The wheels were the last argument. Three rim studies share one hub and barrel, so changing them changes only the surface between the spokes, never the stance. The line stays the line." },
          { type: "h", text: "Seeing it for yourself" },
          { type: "p", text: "The profile is where the idea is easiest to check. In the configurator, the profile camera puts the line flat across the screen; switch to matte Sand and the reflections disappear, leaving only the shape." },
        ],
        cta: { label: "Open the profile view", search: "?paint=sand&view=profile" },
      },
      {
        slug: "light-signature",
        number: "Journal N°02",
        title: "Light as a signature",
        dek: "On a light bar that disappears by day, and on lighting the whole car for three different moods.",
        readTime: "3 min read",
        hero: "detail-light",
        heroAlt: "Close-up of the ARC-01 nose in Fjord teal at night, the white light line lit across the front.",
        heroCaption: "Fjord · Night — the front light line",
        blocks: [
          { type: "p", text: "A car's lamps usually give it a face. ARC-01 was given a line instead: one horizontal bar across the nose and one across the tail, each following the body surface from edge to edge." },
          { type: "h", text: "Gone by day" },
          { type: "p", text: "Switched off, the bar sits in a shallow recess over two smoked lens units and almost disappears. The front reads as a single clean surface. That was the brief — light should be something the car does, not something it wears." },
          { type: "quote", text: "Light should be something the car does, not something it wears." },
          { type: "h", text: "Three moods" },
          { type: "p", text: "The configurator lights ARC-01 three ways. Studio is a neutral cyclorama for judging colour. Dusk drops a low warm key across the flank under a blue sky, so the shoulder line catches a single long highlight. Night darkens the room and turns both light bars on." },
          { type: "figure", image: "rear-three-quarter", alt: "ARC-01 from the rear three-quarter in Oxide red at dusk, the red rear light bar lit.", caption: "Dusk — the rear bar lit, the shoulder catching the low key" },
          { type: "p", text: "None of these rooms is a photograph. Each is generated in code — a gradient dome with emissive panels — so the reflections on the paint always come from light that could plausibly exist, and the same rooms are used for the renders on this site." },
          { type: "h", text: "Try the night" },
          { type: "p", text: "The front camera at night is the clearest view of the signature. From there, orbit slowly to the rear and watch the second bar come into view." },
        ],
        cta: { label: "See it at night", search: "?light=night&view=front" },
      },
    ],
  },

  showroom: {
    meta: {
      title: "Showroom — Talk to the people who built it · Ostrel · IYC concept demo",
      description:
        "There are no dealers, test drives or orders for the fictional ARC-01. Bring your configuration, see it in every form, and contact IYC at iyc.global.",
    },
    kicker: "Showroom",
    title: "The showroom is wherever you open it.",
    lede: "There are no dealerships, no test drives and nothing to order. ARC-01 lives as a digital study — and this page is where you bring your configuration.",
    yours: {
      title: "Your configuration",
      none: "No configuration yet. Build one in the configurator and use “Take it to the showroom” to bring it here.",
      start: "Start configuring",
      continue: "Continue configuring",
      code: "Configuration code",
    },
    ways: {
      title: "Three ways to see ARC-01",
      items: [
        { title: "Live in 3D", body: "Orbit, zoom and refinish the real model from six camera positions.", cta: "Open the configurator", route: "configure" },
        { title: "In the gallery", body: "Rendered stills and close-ups of the same geometry.", cta: "View ARC-01", route: "arc01" },
        { title: "On the drawing board", body: "Two proportion studies that stretch the ARC-01 line.", cta: "Read the studies", route: "studies" },
      ],
    },
    contact: {
      kicker: "Talk to us",
      title: "Every product has a configuration worth seeing.",
      body: "Ostrel is fictional; the craft is real. IYC designs and builds interactive 3D product experiences like this one. Start a conversation on IYC's own site.",
      cta: "Start a conversation at iyc.global",
      note: "Opens iyc.global in a new tab. Nothing is submitted from this site, and no personal data is collected here.",
    },
    faqTitle: "Questions",
    faq: [
      { q: "Can I buy or reserve ARC-01?", a: "No. ARC-01 is a design study by a fictional studio. There is no vehicle, price, reservation or order." },
      { q: "Can I book a test drive or visit a dealer?", a: "No. There are no dealers, showrooms or test drives. The configurator is the only place to see ARC-01." },
      { q: "Are the images photographs?", a: "No. The renders are computer renders of the same digital model the configurator uses, and the drawings are line drawings. Three images — the home cover and two gallery frames — are AI-generated concept images that differ from the modelled car. Each image is labelled as what it is." },
      { q: "Are the dimensions real?", a: "They are measured from the digital study model to describe its proportions. They are not a vehicle specification." },
      { q: "Who made this?", a: "IYC, as a concept demonstration of interactive 3D product experiences. Ostrel and every product name on the site are invented." },
    ],
    imageAlt: "Chalk white ARC-01 in a dark gallery with a horizontal light slot on the wall.",
  },
};
