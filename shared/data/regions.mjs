// F3 regions around St. Louis, for the "Neighboring Regions" section on every region's home page.
// A region's own entry (`id`) is left out on its own site. No href: the tile isn't a link, and shows `label` as a note.
// img: a logo in shared/public/images/regions/, with its size and tilt in the corner of the tile.
export const REGION_GROUPS = [
  { name: "Core & West County", regions: [
    { name: "F3 Saint Louis", note: "(The OG Region)", href: "https://f3stlouis.com/", label: "f3stlouis.com", img: "region-saintlouis.png", size: 170, turn: -8,
      text: "The OG for Missouri, the Saint Louis region has grown from 5 PAX to well into the four-figure range since 2017. Starting out with just one AO (“The Huck” in Clayton), the Saint Louis area just keeps experiencing explosive growth, as seen by all the regions that have spun off in the past few years." },
    { id: "spirit", name: "F3 Spirit of St. Louis", note: "(SoSL)", href: "https://www.facebook.com/f3spiritstl/", label: "facebook.com/f3spiritstl", img: "region-spirit.png", size: 170, turn: 6,
      text: "The Outer Belt region of St. Louis County, F3 SoSL serves the PAX West of Interstate 270 up to the borders of JeffCo and St. Charles. From Fenton to Chesterfield to Pacific, if you are looking for a great workout in the Westward Expansion of St. Louis, this is your place." },
    { id: "monarch", name: "F3 Monarch STL", href: "https://f3-monarchstl.com/", label: "f3-monarchstl.com", img: "region-monarch.png", size: 170, turn: 6,
      text: "Our western neighbor became its own region in 2026. Monarch serves Wildwood, Ballwin, Ellisville and Chesterfield, with 10 AOs and workouts every day of the week." },
  ] },
  { name: "City & South", regions: [
    // Site down since Dec 2026. When it is back, add href: 'https://www.f3cityofstlouis.com/' and set label to 'f3cityofstlouis.com'
    { name: "F3 City of St. Louis", label: "Website is down right now", img: "region-stlcity.png", size: 170, turn: -4,
      text: "In July 2022, we continued our expansion through our starfish model by establishing the City of St. Louis region, which includes all AOs inside St. Louis City limits as well as our Illinois AOs." },
    { name: "F3 Jefferson County", note: "(JeffCo)", href: "https://www.facebook.com/f3jeffco/", label: "facebook.com/f3jeffco", img: "region-jeffco.png", size: 170, turn: 5,
      text: "Heading South, the Jefferson County region split into a separate region in October, 2021. This region has strong growth and an amazing leadership team to keep the PAX accelerating." },
  ] },
  { name: "North & St. Charles", regions: [
    { name: "F3 St. Charles County", href: "https://www.facebook.com/f3stcharles/", label: "facebook.com/f3stcharles", img: "region-stcharles.png", size: 170, turn: -6,
      text: "Our northernmost region, Saint Charles, separated into a distinct region in June of 2021. Serving the PAX of St. Charles County, there are some amazingly beautiful, riverfront AOs for a perfect start to your day." },
    { name: "F3 St. Charles City", note: "(The Chuck)", href: "https://f3thechuck.com/", label: "f3thechuck.com", img: "region-stcharlescity.png", size: 170, turn: 4,
      text: "Expansion continues as the St. Charles area has grown to the point where a separate region was needed for the city limits. “The Chuck” holds beatdowns at some of the finest parking lots and parks in St. Charles City." },
  ] },
  { name: "Outer Regional & Metro East", regions: [
    { name: "F3 SOIL", note: "(Southern Illinois / Metro East)", href: "https://f3soil.com/", label: "f3soil.com", img: "region-nation.png", size: 150, turn: -5,
      text: "F3 SOIL is the (SO)uthern (IL)linois and St. Louis Metro East region of F3." },
    { name: "F3 Washington, MO", href: "https://f3washmo.com/", label: "f3washmo.com", img: "region-nation.png", size: 150, turn: 7,
      text: "Our Washington Missouri region also split into a distinct F3 region in June of 2021. Serving the PAX of Franklin County, the region continues to spread westbound!" },
  ] },
  { name: "Southwest County", regions: [
    { name: "F3 County Line", href: "https://f3stlcountyline.com/", label: "f3stlcountyline.com", img: "region-countyline.png", size: 150, turn: -6,
      text: "Serving Eureka and the far western reaches of St. Louis County, right along the Franklin County line." },
    { name: "F3 Meramec STL", href: "https://www.f3meramecstl.com/", label: "f3meramecstl.com", img: "region-meramec.jpg", size: 150, turn: 5,
      text: "Our region that serves Fenton and Valley Park with all your needs." },
  ] },
];
