"use client";

// English / Khmer UI text. Place and business names stay as they come from the data.
// Khmer text: please have a native speaker review before public launch.

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { camdx, SERVICES } from "./camdx";

export type Lang = "en" | "km";

const D = {
  tagline: ["Verified travel, powered by CamDX", "ដំណើរកម្សាន្តដែលបានផ្ទៀងផ្ទាត់ ដោយ CamDX"],
  camdxLinked: ["CamDX linked", "ភ្ជាប់ CamDX"],
  whereNext: ["Where to next?", "ទៅលេងណាបន្ទាប់?"],
  onlyLicensed: ["Only places licensed by the Ministry of Tourism.", "មានតែទីកន្លែងដែលមានអាជ្ញាប័ណ្ណពីក្រសួងទេសចរណ៍ប៉ុណ្ណោះ។"],
  verifiedPlaces: ["{n} verified places in Kampot", "ទីកន្លែងបានផ្ទៀងផ្ទាត់ {n} នៅកំពត"],
  from: ["From", "ចេញពី"],
  to: ["To", "ទៅកាន់"],
  arrive: ["Arrive", "ថ្ងៃទៅដល់"],
  leave: ["Leave", "ថ្ងៃត្រឡប់"],
  travellers: ["Travellers", "អ្នកធ្វើដំណើរ"],
  people: ["{n} people", "{n} នាក់"],
  person: ["1 person", "1 នាក់"],
  solo: ["Solo", "ម្នាក់ឯង"],
  couple: ["Couple", "ពីរនាក់"],
  friends: ["Friends", "មិត្តភក្តិ"],
  group: ["Big group", "ក្រុមធំ"],
  bigGroupHint: ["Big group: we'll suggest a private group van.", "ក្រុមធំ៖ យើងនឹងណែនាំឡានក្រុមឯកជន។"],
  budgetPP: ["Budget / person / day", "ថវិកា / នាក់ / ថ្ងៃ"],
  saver: ["Saver", "សន្សំ"],
  comfort: ["Comfort", "សមរម្យ"],
  treat: ["Treat yourself", "ប្រណីត"],
  tripTotal: ["About {x} for the whole trip · {n} people · {d} days", "ប្រហែល {x} សម្រាប់ដំណើរទាំងមូល · {n} នាក់ · {d} ថ្ងៃ"],
  vibeTitle: ["Your vibe", "ចំណូលចិត្តរបស់អ្នក"],
  pickUp3: ["pick up to 3", "ជ្រើសបានដល់ ៣"],
  nature: ["Nature", "ធម្មជាតិ"],
  chill: ["Chill", "សម្រាកលំហែ"],
  food: ["Food", "ម្ហូប"],
  culture: ["Culture", "វប្បធម៌"],
  adventure: ["Adventure", "ផ្សងព្រេង"],
  nightlife: ["Nightlife", "ជីវិតពេលយប់"],
  build: ["Build my verified trip", "បង្កើតដំណើររបស់ខ្ញុំ"],
  placesIn: ["Places in Kampot", "កន្លែងល្បីៗនៅកំពត"],
  placesInSub: ["Tap + to make sure it's in your trip", "ចុច + ដើម្បីដាក់ក្នុងដំណើររបស់អ្នក"],
  add: ["Add", "បន្ថែម"],
  added: ["Added", "បានបន្ថែម"],
  free: ["Free", "ឥតគិតថ្លៃ"],
  navPlan: ["Plan", "ផែនការ"],
  navTrip: ["My trip", "ដំណើរខ្ញុំ"],
  navCheck: ["Check", "ពិនិត្យ"],
  navProvince: ["Province", "ខេត្ត"],
  stickerPepper: ["Pepper country!", "ស្រុកម្រេច!"],
  stickerSunset: ["Sunset river", "ទន្លេពេលថ្ងៃលិច"],
  stickerStudent: ["Student fave", "សិស្សចូលចិត្ត"],

  step2: ["Step 2 of 3", "ជំហានទី ២ នៃ ៣"],
  skip: ["Skip", "រំលង"],
  placesLove: ["Places you already love", "កន្លែងដែលអ្នកចូលចិត្ត"],
  placesSub: ["We check each one through CamDX, then plan your trip around them.", "យើងពិនិត្យកន្លែងនីមួយៗតាម CamDX រួចរៀបចំដំណើរជុំវិញវា។"],
  searchPh: ["Search, or paste a TikTok / Maps link", "ស្វែងរក ឬបិទភ្ជាប់តំណ TikTok / Maps"],
  tryOne: ["Try one", "សាកល្បង"],
  checking: ["Checking {q} through CamDX…", "កំពុងពិនិត្យ {q} តាម CamDX…"],
  motVerified: ["MoT verified", "ក្រសួងទេសចរណ៍បញ្ជាក់"],
  fitsBudget: ["fits your budget", "សមនឹងថវិកា"],
  overBudget: ["over your daily budget", "លើសថវិកាប្រចាំថ្ងៃ"],
  publicPlace: ["Public place", "ទីសាធារណៈ"],
  bestAt: ["best at {t}", "ល្អបំផុតពេល {t}"],
  noLicence: ["No MoT licence on record", "គ្មានអាជ្ញាប័ណ្ណពីក្រសួងទេសចរណ៍"],
  licSuspended: ["Licence suspended", "អាជ្ញាប័ណ្ណត្រូវបានផ្អាក"],
  licExpired: ["Licence expired", "អាជ្ញាប័ណ្ណផុតកំណត់"],
  fromSource: ["From {s}", "ពី {s}"],
  altIntro: ["Verified places like it, for {b} / day and your vibe:", "កន្លែងស្រដៀងគ្នាដែលបានផ្ទៀងផ្ទាត់ សមនឹង {b}/ថ្ងៃ និងចំណូលចិត្តរបស់អ្នក៖"],
  noAlt: ["No verified alternative fits your budget yet. Try a higher budget.", "មិនទាន់មានជម្រើសដែលសមនឹងថវិកាទេ។ សាកល្បងបង្កើនថវិកា។"],
  BEST: ["BEST MATCH", "សមបំផុត"],
  CHEAP: ["CHEAPEST", "ថោកបំផុត"],
  SPLURGE: ["SPLURGE", "ប្រណីត"],
  keepOwn: ["Keep it anyway as my own stop (shown as not verified)", "រក្សាទុកជាកន្លែងផ្ទាល់ខ្លួន (បង្ហាញថាមិនទាន់ផ្ទៀងផ្ទាត់)"],
  picksPerDay: ["Your picks per day", "ការជ្រើសរើសក្នុងមួយថ្ងៃ"],
  of: ["of", "នៃ"],
  planAround: ["Plan my route around these", "រៀបចំផ្លូវជុំវិញកន្លែងទាំងនេះ"],
  planRoute: ["Plan my route", "រៀបចំផ្លូវ"],

  kampotTrip: ["Kampot trip", "ដំណើរទៅកំពត"],
  overview: ["Overview", "ទិដ្ឋភាពរួម"],
  gettingThere: ["Getting there", "ធ្វើដំណើរទៅ"],
  gettingBack: ["Coming back", "ត្រឡប់មកវិញ"],
  whereSleep: ["Where to sleep", "កន្លែងស្នាក់នៅ"],
  whereEat: ["Where to eat", "កន្លែងញ៉ាំ"],
  departs: ["Departs", "ចេញដំណើរ"],
  pickup: ["Pick-up", "កន្លែងឡើង"],
  hours: ["{h} h", "{h} ម៉ោង"],
  perPerson: ["/ person", "/ នាក់"],
  perNight: ["/ night", "/ យប់"],
  nights: ["{n} nights", "{n} យប់"],
  licensed: ["licensed", "មានអាជ្ញាប័ណ្ណ"],
  days: ["{n} days", "{n} ថ្ងៃ"],
  shareAnon: ["Share my trip anonymously so Kampot can plan", "ចែករំលែកដំណើរដោយអនាមិក ដើម្បីជួយខេត្តកំពតរៀបចំ"],
  openMaps: ["Open in Maps", "បើកក្នុងផែនទី"],
  saveTrip: ["Save trip", "រក្សាទុកដំណើរ"],
  savedShare: ["Saved. Kampot now knows {n} more people are coming.", "បានរក្សាទុក។ ខេត្តកំពតដឹងថាមាន {n} នាក់ទៀតនឹងមក។"],
  savedPrivate: ["Saved to My trips. Nothing was shared.", "បានរក្សាទុក។ មិនបានចែករំលែកអ្វីទេ។"],
  checkingCamdx: ["Checking licences, events and weather through CamDX…", "កំពុងពិនិត្យអាជ្ញាប័ណ្ណ ព្រឹត្តិការណ៍ និងអាកាសធាតុ តាម CamDX…"],
  tryAgain: ["Try again", "ព្យាយាមម្ដងទៀត"],
  builtFrom: ["Built from {n} CamDX exchanges · 0 unverified recommendations", "បង្កើតពីការផ្លាស់ប្ដូរទិន្នន័យ CamDX {n} ដង · គ្មានការណែនាំមិនបានផ្ទៀងផ្ទាត់"],
  recommended: ["Recommended", "ណែនាំ"],
  fastest: ["Fastest", "លឿនបំផុត"],
  cheapestT: ["Cheapest", "ថោកបំផុត"],
  forGroups: ["Best for big groups", "ល្អសម្រាប់ក្រុមធំ"],
  chosen: ["Chosen", "បានជ្រើស"],
  inYourPlan: ["In your plan", "ក្នុងផែនការ"],
  seeDays: ["See it day by day →", "មើលតាមថ្ងៃ →"],
  tag_verified: ["MoT verified", "ក្រសួងទេសចរណ៍បញ្ជាក់"],
  tag_pick: ["Your pick · verified", "ជម្រើសរបស់អ្នក · បានផ្ទៀងផ្ទាត់"],
  tag_pickPublic: ["Your pick · public place", "ជម្រើសរបស់អ្នក · ទីសាធារណៈ"],
  tag_public: ["Public place", "ទីសាធារណៈ"],
  tag_event: ["Kampot Tourism event", "ព្រឹត្តិការណ៍ទេសចរណ៍កំពត"],
  tag_moved: ["Moved for weather", "ប្ដូរម៉ោងដោយសារអាកាសធាតុ"],
  tag_own: ["Your stop · not verified", "កន្លែងរបស់អ្នក · មិនទាន់ផ្ទៀងផ្ទាត់"],

  isLicensed: ["Is this place licensed?", "កន្លែងនេះមានអាជ្ញាប័ណ្ណទេ?"],
  checkedLive: ["Checked live against the Ministry of Tourism registry.", "ពិនិត្យផ្ទាល់ជាមួយបញ្ជីអាជ្ញាប័ណ្ណរបស់ក្រសួងទេសចរណ៍។"],
  officialLink: ["Official sandbox: trace a licence across MOT → MOC → MEF →", "ទិន្នន័យផ្លូវការ៖ តាមដានអាជ្ញាប័ណ្ណ MOT → MOC → MEF →"],
  checkPh: ["Hotel, guide or tour name", "ឈ្មោះសណ្ឋាគារ មគ្គុទ្ទេសក៍ ឬដំណើរកម្សាន្ត"],
  checkBtn: ["Check", "ពិនិត្យ"],
  socialTry: ["Seen on social media? Try one", "ឃើញនៅលើបណ្ដាញសង្គម? សាកល្បង"],
  asking: ["Asking the Ministry of Tourism through CamDX…", "កំពុងសួរក្រសួងទេសចរណ៍តាម CamDX…"],
  msgVerified: ["Licensed by the Ministry of Tourism. Safe to book.", "មានអាជ្ញាប័ណ្ណពីក្រសួងទេសចរណ៍។ អាចកក់បានដោយទុកចិត្ត។"],
  msgSuspended: ["This licence is suspended. It is hidden from every itinerary until MoT restores it.", "អាជ្ញាប័ណ្ណនេះត្រូវបានផ្អាក។ វានឹងមិនបង្ហាញក្នុងដំណើរណាមួយទេ រហូតដល់ក្រសួងទេសចរណ៍ស្ដារឡើងវិញ។"],
  msgExpired: ["This licence has expired. VisitKH will not recommend it.", "អាជ្ញាប័ណ្ណនេះផុតកំណត់ហើយ។ VisitKH នឹងមិនណែនាំទេ។"],
  msgNotFound: ["No licence on record. VisitKH will never recommend this place.", "គ្មានកំណត់ត្រាអាជ្ញាប័ណ្ណ។ VisitKH នឹងមិនណែនាំកន្លែងនេះទេ។"],
  L_VERIFIED: ["VERIFIED", "បានផ្ទៀងផ្ទាត់"],
  L_NOTFOUND: ["NOT FOUND", "រកមិនឃើញ"],
  L_SUSPENDED: ["SUSPENDED", "ត្រូវបានផ្អាក"],
  L_EXPIRED: ["EXPIRED", "ផុតកំណត់"],
  rLicence: ["Licence", "អាជ្ញាប័ណ្ណ"],
  rCategory: ["Category", "ប្រភេទ"],
  rValid: ["Valid until", "សុពលភាពដល់"],
  rStatus: ["Status", "ស្ថានភាព"],
  rRegistry: ["Registry", "បញ្ជី"],
  rChecked: ["Checked", "ពិនិត្យនៅ"],
  rNone: ["None on record", "គ្មានកំណត់ត្រា"],
  rMot: ["Ministry of Tourism", "ក្រសួងទេសចរណ៍"],
  seenOn: ["Seen on {s} · claims ${p}", "ឃើញនៅលើ {s} · ប្រកាសតម្លៃ ${p}"],
  searchedByName: ["Searched by name", "ស្វែងរកតាមឈ្មោះ"],
  move_walk: ["Walk", "ដើរ"],
  move_bike: ["Bicycle", "កង់"],
  move_scooter: ["Scooter", "ម៉ូតូជួល"],
  move_tuktuk: ["Tuk-tuk", "រ៉ឺម៉ក"],
  gettingAround: ["Getting around today", "ការធ្វើដំណើរថ្ងៃនេះ"],
  tooFar: ["too far", "ឆ្ងាយពេក"],
  mins: ["{m} min", "{m} នាទី"],
  tapToSwap: ["Tap a pin or number to change a place", "ចុចលើលេខ ដើម្បីប្ដូរកន្លែង"],
  swapTitle: ["Change: {name}", "ប្ដូរ៖ {name}"],
  swapSub: ["Similar places that fit your budget and vibe", "កន្លែងស្រដៀងគ្នាដែលសមនឹងថវិកា និងចំណូលចិត្ត"],
  swapFixed: ["This stop is fixed (transport or event). Change transport in Overview.", "កន្លែងនេះប្ដូរមិនបានទេ (ការធ្វើដំណើរ ឬព្រឹត្តិការណ៍)។ ប្ដូរការធ្វើដំណើរនៅទិដ្ឋភាពរួម។"],
  swapNone: ["No similar places within your budget right now.", "មិនមានកន្លែងស្រដៀងគ្នាក្នុងថវិការបស់អ្នកទេ។"],
  close: ["Close", "បិទ"],
  choose: ["Choose", "ជ្រើសរើស"],
  tag_community: ["Community gem · not verified", "កន្លែងសហគមន៍ · មិនទាន់ផ្ទៀងផ្ទាត់"],
  showGems: ["Include community hidden gems (rated by travellers, not verified)", "បញ្ចូលកន្លែងលាក់កំបាំងពីសហគមន៍ (វាយតម្លៃដោយអ្នកដំណើរ មិនទាន់ផ្ទៀងផ្ទាត់)"],
  tightTitle: ["Your budget is a bit tight", "ថវិការបស់អ្នកតឹងបន្តិច"],
  tightSub: ["This trip costs {x} per person; your budget is {b}. Try:", "ដំណើរនេះចំណាយ {x} ក្នុងមួយនាក់ ថវិការបស់អ្នក {b}។ សាកល្បង៖"],
  fix_transport: ["Take the cheapest bus or van", "ជិះឡានថោកបំផុត"],
  fix_stay: ["Stay somewhere cheaper", "ស្នាក់នៅកន្លែងថោកជាង"],
  fix_move: ["Rent a bike or scooter instead of tuk-tuks", "ជួលកង់ ឬម៉ូតូជំនួសរ៉ឺម៉ក"],
  fix_raise: ["Or raise your budget to {b} / day", "ឬបង្កើនថវិកាដល់ {b} / ថ្ងៃ"],
  saveX: ["save {x}", "សន្សំ {x}"],
  fitsGood: ["Fits your budget · {x} left", "សមនឹងថវិកា · នៅសល់ {x}"],
  passTitle: ["VisitKH Pass", "VisitKH Pass"],
  passSub: ["Pay once for the whole trip. Scan one QR at {n} partners and get {d}% off.", "បង់ម្ដងសម្រាប់ដំណើរទាំងមូល។ ស្កេន QR តែមួយនៅដៃគូ {n} កន្លែង ទទួលការបញ្ចុះ {d}%។"],
  passSave: ["You save about {x}", "អ្នកសន្សំបានប្រហែល {x}"],
  getPass: ["Get the Pass · {x} / person", "ទិញ Pass · {x} / នាក់"],
  rateTrip: ["Rate my trip", "វាយតម្លៃដំណើរ"],
  navGems: ["Gems", "កន្លែងល្អ"],
  navPass: ["Pass", "Pass"],
  comTitle: ["Hidden gems by travellers", "កន្លែងលាក់កំបាំងពីអ្នកដំណើរ"],
  comSub: ["Added by travellers and local businesses. Not verified by the Ministry, but rated and checked by real visitors.", "បន្ថែមដោយអ្នកដំណើរ និងអាជីវកម្មក្នុងតំបន់។ មិនទាន់ផ្ទៀងផ្ទាត់ដោយក្រសួង ប៉ុន្តែវាយតម្លៃដោយអ្នកទស្សនាពិតៗ។"],
  addPlace: ["Add a place", "បន្ថែមកន្លែង"],
  reviewsN: ["{n} reviews", "{n} មតិ"],
  realVotes: ["{n} say it's real", "{n} នាក់ថាពិត"],
  notRealVotes: ["{n} say not as described", "{n} នាក់ថាមិនដូចការពិពណ៌នា"],
  hiddenGem: ["Hidden gem", "កន្លែងលាក់កំបាំង"],
  byBusiness: ["Added by a business · no MoT licence yet", "បន្ថែមដោយអាជីវកម្ម · មិនទាន់មានអាជ្ញាប័ណ្ណ"],
  byTraveller: ["Added by a traveller", "បន្ថែមដោយអ្នកដំណើរ"],
  locationTbc: ["Location to confirm", "ទីតាំងត្រូវបញ្ជាក់"],
  writeReview: ["Rate & share", "វាយតម្លៃ និងចែករំលែក"],
  wasReal: ["Was it real and as described?", "តើវាពិត និងដូចការពិពណ៌នាទេ?"],
  yes: ["Yes", "បាទ/ចាស"],
  no: ["No", "ទេ"],
  yourExperience: ["Your experience (optional)", "បទពិសោធន៍របស់អ្នក (មិនចាំបាច់)"],
  addPhoto: ["Add a photo", "បន្ថែមរូបថត"],
  post: ["Post", "បង្ហោះ"],
  thanks: ["Thanks! Your check helps other travellers.", "អរគុណ! ការពិនិត្យរបស់អ្នកជួយអ្នកដំណើរផ្សេងទៀត។"],
  placeName: ["Place name", "ឈ្មោះកន្លែង"],
  typeL: ["Type", "ប្រភេទ"],
  areaL: ["Area", "តំបន់"],
  describe: ["Short description", "ការពិពណ៌នាខ្លី"],
  priceL: ["Price per person (USD)", "តម្លៃក្នុងមួយនាក់ (USD)"],
  iAm: ["I am", "ខ្ញុំជា"],
  travellerL: ["A traveller", "អ្នកដំណើរ"],
  ownerL: ["The business owner", "ម្ចាស់អាជីវកម្ម"],
  ownerNote: ["Business owners: get your MoT licence checked to appear as a recommended place.", "ម្ចាស់អាជីវកម្ម៖ ផ្ទៀងផ្ទាត់អាជ្ញាប័ណ្ណពីក្រសួងទេសចរណ៍ ដើម្បីបង្ហាញជាកន្លែងណែនាំ។"],
  submitPlace: ["Add to VisitKH", "បន្ថែមទៅ VisitKH"],
  milestones: ["Your milestones", "សមិទ្ធផលរបស់អ្នក"],
  mGem: ["Gem hunter · visit 3 hidden gems", "អ្នកស្វែងរកកន្លែងល្អ · ទៅលេង ៣ កន្លែង"],
  mReviewer: ["Truth checker · review 3 places", "អ្នកពិនិត្យការពិត · វាយតម្លៃ ៣ កន្លែង"],
  mAdder: ["Local hero · add a new place", "វីរបុរសក្នុងតំបន់ · បន្ថែមកន្លែងថ្មី"],
  iWasHere: ["I was here", "ខ្ញុំបានទៅទីនេះ"],
  tour: ["Tour", "ដំណើរកម្សាន្ត"],
  stay: ["Stay", "កន្លែងស្នាក់នៅ"],
  passHero: ["One pass. Whole trip. No cash.", "Pass មួយ។ ដំណើរទាំងមូល។ គ្មានសាច់ប្រាក់។"],
  passHow1: ["Pay once in the app (KHQR coming soon)", "បង់ម្ដងក្នុងកម្មវិធី (KHQR ឆាប់ៗនេះ)"],
  passHow2: ["Show this QR at any VisitKH partner", "បង្ហាញ QR នេះនៅដៃគូ VisitKH"],
  passHow3: ["Get {d}% off, no paying one by one", "ទទួលការបញ្ចុះ {d}% មិនចាំបាច់បង់ម្ដងមួយៗ"],
  passPartners: ["Partners on your trip", "ដៃគូក្នុងដំណើររបស់អ្នក"],
  passDemo: ["Demo only: no real payment is taken.", "សម្រាប់បង្ហាញប៉ុណ្ណោះ៖ មិនមានការទូទាត់ពិតទេ។"],
  passActive: ["Pass active", "Pass កំពុងដំណើរការ"],
  passValid: ["Valid {a} – {b}", "មានសុពលភាព {a} – {b}"],
  buyNow: ["Subscribe for this trip", "ជាវសម្រាប់ដំណើរនេះ"],
  passPrice: ["{x} per person · whole trip", "{x} ក្នុងមួយនាក់ · ដំណើរទាំងមូល"],
  rateTitle: ["How was your trip?", "ដំណើររបស់អ្នកយ៉ាងម៉េចដែរ?"],
  rateSub: ["Your honest check keeps VisitKH real: no fakes, no scams.", "ការពិនិត្យដោយស្មោះត្រង់ ធ្វើឲ្យ VisitKH ពិតប្រាកដ៖ គ្មានការក្លែងបន្លំ គ្មានការបោកប្រាស់។"],
  asDescribed: ["As described", "ដូចការពិពណ៌នា"],
  report: ["Report a problem", "រាយការណ៍បញ្ហា"],
  sendRatings: ["Send my ratings", "ផ្ញើការវាយតម្លៃ"],
  rateThanks: ["Thank you! {n} places checked. Places with problems are flagged for review.", "អរគុណ! បានពិនិត្យ {n} កន្លែង។ កន្លែងដែលមានបញ្ហានឹងត្រូវពិនិត្យបន្ថែម។"],
  lowBudgetTip: ["Tight budget? We'll pick the bus, dorms, bikes and street food for you.", "ថវិកាតិច? យើងនឹងជ្រើសឡានក្រុង បន្ទប់រួម កង់ និងម្ហូបតាមផ្លូវឲ្យ។"],
  healthNearby: ["Health facilities nearby · MOH", "មណ្ឌលសុខភាពនៅជិត · ក្រសួងសុខាភិបាល"],
  rateLive: ["1 USD = {r}៛ · NBC rate via CamDX (simulated) · {d}", "1 ដុល្លារ = {r}៛ · អត្រា NBC តាម CamDX (ធ្វើត្រាប់តាម) · {d}"],
  rateDefault: ["1 USD ≈ {r}៛ · default rate (CamDX rate unavailable)", "1 ដុល្លារ ≈ {r}៛ · អត្រាលំនាំដើម"],
} as const;

export type Key = keyof typeof D;

export type Rate = { usdKhr: number; date: string; live: boolean };
type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, vars?: Record<string, string | number>) => string; rate: Rate };
const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => D[k][0], rate: { usdKhr: 4100, date: "", live: false } });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [rate, setRate] = useState<Rate>({ usdKhr: KHR_PER_USD, date: "", live: false });
  // Exchange rate from the (simulated) National Bank of Cambodia service on CamDX, once per visit.
  useEffect(() => {
    camdx<{ rate: number; date: string }>(SERVICES.officialRate)
      .then((r) => { if (r.rate > 0) { khrPerUsd = r.rate; setRate({ usdKhr: r.rate, date: r.date, live: true }); } })
      .catch(() => {});
  }, []);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("vkh-lang");
      if (saved === "km" || saved === "en") setLangState(saved);
    } catch {}
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem("vkh-lang", l); } catch {}
  }, []);
  const t = useCallback(
    (k: Key, vars?: Record<string, string | number>) => {
      let s: string = D[k][lang === "km" ? 1 : 0];
      if (vars) for (const [v, x] of Object.entries(vars)) s = s.replaceAll(`{${v}}`, String(x));
      return s;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, rate],
  );
  return <LangContext.Provider value={{ lang, setLang, t, rate }}>{children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);

export function LangToggle({ dark = false }: { dark?: boolean }) {
  const { lang, setLang } = useT();
  const base = { height: 30, padding: "0 10px", border: 0, borderRadius: 999, cursor: "pointer", font: "600 12px var(--body)" } as const;
  return (
    <div role="group" aria-label="Language" style={{ display: "inline-flex", padding: 3, borderRadius: 999, background: dark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.75)", border: "1px solid rgba(255,255,255,0.9)", backdropFilter: "blur(12px)" }}>
      <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")} style={{ ...base, background: lang === "en" ? "var(--ink)" : "transparent", color: lang === "en" ? "#fff" : dark ? "#fff" : "var(--ink)" }}>EN</button>
      <button type="button" aria-pressed={lang === "km"} onClick={() => setLang("km")} style={{ ...base, fontFamily: "'Kantumruy Pro', var(--body)", background: lang === "km" ? "var(--ink)" : "transparent", color: lang === "km" ? "#fff" : dark ? "#fff" : "var(--ink)" }}>ខ្មែរ</button>
    </div>
  );
}

/** Default USD → riel, replaced by the CamDX (NBC, simulated) rate once it loads. */
export const KHR_PER_USD = 4100;
let khrPerUsd = KHR_PER_USD;
/** Riel equivalent of a dollar amount, rounded to 100 riel, e.g. "≈ 73,800៛". */
export const riel = (usd: number) => `≈ ${(Math.round((usd * khrPerUsd) / 100) * 100).toLocaleString("en-US")}៛`;
/** "$18 (≈ 73,800៛)" for text inside sentences. */
export const usdKhr = (usd: number) => `$${Math.round(usd).toLocaleString("en-US")} (${riel(usd)})`;
