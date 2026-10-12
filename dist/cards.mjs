const entries = [
['zeus','Zeus','Gods','Legendary','Lord of the Sky','bolt','Storm blue','Ruler of Olympus, Zeus governs the sky and thunder. His lightning bolt is a symbol of divine authority.','Thunderbolt · Eagle · Oak'],
['athena','Athena','Gods','Legendary','Wisdom & Warfare','owl','Olive gold','Athena embodies wisdom, strategy and skilled craft. The city of Athens took its name from its patron goddess.','Owl · Olive tree · Aegis'],
['poseidon','Poseidon','Gods','Legendary','Keeper of the Seas','trident','Sea blue','Poseidon rules the sea and is associated with earthquakes and horses. His trident can stir or still the waves.','Trident · Horse · Sea'],
['hades','Hades','Gods','Epic','Lord of the Underworld','gate','Underworld','Hades rules the realm of the dead alongside Persephone. He guards the boundary between the living and the departed.','Helm · Cerberus · Pomegranate'],
['apollo','Apollo','Gods','Rare','Light & Prophecy','sun','Sun gold','Apollo is a god of music, prophecy and healing. His oracle at Delphi was consulted throughout the ancient Greek world.','Lyre · Laurel · Bow'],
['artemis','Artemis','Gods','Rare','Lady of the Wild','bow','Forest green','Artemis is the goddess of the hunt and wild places. She is often pictured with a bow and accompanied by a deer.','Bow · Deer · Moon'],
['ares','Ares','Gods','Uncommon','God of War','sword','Bronze red','Ares personifies the fierce and violent side of war. His symbols are the weapons and armor of the battlefield.','Spear · Helmet · Shield'],
['hermes','Hermes','Gods','Uncommon','Messenger of Olympus','wing','Olive gold','Hermes carries messages for the gods and protects travelers. He also guides souls on their journey to the underworld.','Winged sandals · Staff · Tortoise'],
['aphrodite','Aphrodite','Gods','Uncommon','Love & Beauty','shell','Bronze red','Aphrodite is the goddess of love, beauty and desire. One tradition tells of her birth from the foam of the sea.','Dove · Rose · Shell'],
['hera','Hera','Gods','Rare','Queen of Olympus','crown','Olive gold','Hera is queen of the gods and a guardian of marriage. The peacock is one of her most recognizable sacred animals.','Peacock · Crown · Pomegranate'],
['demeter','Demeter','Gods','Common','Mother of the Harvest','wheat','Forest green','Demeter presides over agriculture and the harvest. Her search for her daughter Persephone lies at the heart of a myth explaining the seasons.','Wheat · Torch · Harvest'],
['dionysus','Dionysus','Gods','Uncommon','Wine & Revelry','vine','Bronze red','Dionysus is the god of wine, festivity and theater. His stories often explore transformation and the breaking of ordinary boundaries.','Grapevine · Ivy · Thyrsus'],
['heracles','Heracles','Heroes','Epic','The Twelve Labors','helmet','Bronze red','Heracles is famed for strength and endurance. His twelve labors include defeating the Nemean Lion and capturing Cerberus.','Lion skin · Club · Bow'],
['achilles','Achilles','Heroes','Rare','Hero of the Iliad','spear','Bronze red','Achilles is the great warrior of the Iliad. His anger and his bond with Patroclus shape the story of the Trojan War.','Spear · Shield · Armor'],
['odysseus','Odysseus','Heroes','Uncommon','The Long Way Home','ship','Sea blue','Odysseus is celebrated for cunning, including the ruse of the Trojan horse. The Odyssey follows his long voyage home to Ithaca after the Trojan War.','Trojan horse · Bow · Ithaca'],
['perseus','Perseus','Heroes','Rare','Slayer of Medusa','sword','Storm blue','With gifts from the gods, Perseus defeated Medusa. He later rescued Andromeda from a sea monster.','Sickle sword · Mirror shield · Winged sandals'],
['theseus','Theseus','Heroes','Common','Into the Labyrinth','shield','Bronze red','Theseus entered the Labyrinth and killed the Minotaur. Ariadne’s thread helped him find his way back out.','Sword · Thread · Athens'],
['atalanta','Atalanta','Heroes','Common','Swift as the Wind','bow','Forest green','Atalanta was a skilled hunter and swift runner. She joined the hunt for the Calydonian Boar.','Bow · Boar · Golden apples'],
['jason','Jason','Heroes','Common','Captain of the Argo','ship','Sea blue','Jason led the Argonauts on a voyage to recover the Golden Fleece. Their ship, the Argo, carried many of Greece’s legendary heroes.','Argo · Golden Fleece · Sea'],
['medusa','Medusa','Creatures','Epic','The Petrifying Gaze','snake','Forest green','Medusa is the mortal Gorgon whose gaze turns people to stone. Perseus approached her using the reflection in a shield.','Serpents · Stone · Mirror'],
['minotaur','Minotaur','Creatures','Uncommon','Heart of the Maze','horns','Bronze red','The Minotaur has the body of a man and the head of a bull. It dwelt in the Labyrinth built by Daedalus on Crete.','Bull · Labyrinth · Crete'],
['cerberus','Cerberus','Creatures','Rare','Guardian of the Underworld','paw','Underworld','Cerberus is the many-headed hound guarding the underworld. Heracles brought him to the surface as the last of his twelve labors.','Hound · Underworld · Gate'],
['hydra','Hydra','Creatures','Uncommon','The Many-Headed','snake','Sea blue','The Hydra was a many-headed serpent of Lerna. Heracles and Iolaus defeated it by preventing its severed heads from regrowing.','Serpent · Marsh · Venom'],
['cyclops','Cyclops','Creatures','Common','One-Eyed Giant','eye','Underworld','Cyclopes are one-eyed giants. In the Odyssey, Odysseus encounters Polyphemus, a Cyclops who lives on a remote island.','Single eye · Cave · Stone'],
['pegasus','Pegasus','Creatures','Uncommon','Wings of the Sky','wing','Storm blue','Pegasus is the winged horse born from Medusa’s blood. He carried the hero Bellerophon into battle against the Chimera.','Wings · Horse · Spring'],
['sphinx','Sphinx','Creatures','Common','Keeper of the Riddle','eye','Olive gold','The Sphinx troubled Thebes with a deadly riddle. Oedipus answered it and freed the city from her threat.','Riddle · Lion · Wings'],
['aegis','The Aegis','Relics','Uncommon','A Divine Protection','shield','Olive gold','The aegis is a protective emblem associated with Zeus and Athena. It is often described or shown bearing the head of a Gorgon.','Shield · Gorgon · Protection'],
['golden-fleece','Golden Fleece','Relics','Rare','Prize of the Argonauts','wheat','Sun gold','The Golden Fleece was kept in Colchis under a serpent’s guard. Jason sought it as the prize of the Argonauts’ voyage.','Golden ram · Colchis · Serpent'],
['trident','Poseidon’s Trident','Relics','Common','Command the Tides','trident','Sea blue','The three-pronged trident is Poseidon’s emblem. In myth, it expresses his power over the sea and the earth.','Three prongs · Waves · Earthquakes'],
['lyre','Apollo’s Lyre','Relics','Common','Harmony of Olympus','lyre','Sun gold','The lyre is closely associated with Apollo and music. In a famous story, Hermes fashioned the first lyre from a tortoise shell.','Music · Strings · Tortoise'],
['sandals','Winged Sandals','Relics','Common','Wings of the Messenger','wing','Storm blue','Winged sandals are worn by Hermes, messenger of the gods. Perseus also receives winged footwear for his journey to Medusa.','Wings · Travel · Hermes'],
['olympus','Mount Olympus','Places','Uncommon','Seat of the Gods','temple','Storm blue','Olympus is the mythic home of the Olympian gods. Its name is also borne by the high mountain on the Greek mainland.','Mountain · Gods · Clouds'],
['delphi','Delphi','Places','Common','The Speaking Oracle','temple','Sun gold','Delphi was a sanctuary of Apollo and home to his oracle. The Pythia delivered prophecies sought by cities and individuals alike.','Oracle · Laurel · Omphalos'],
['tartarus','Tartarus','Places','Epic','Beyond the Deep','gate','Underworld','Tartarus is a deep region beneath the underworld, a place of confinement and punishment. The defeated Titans were imprisoned there.','Abyss · Titans · Chains'],
['labyrinth','The Labyrinth','Places','Common','A Thousand Turns','maze','Bronze red','Daedalus built the Labyrinth to contain the Minotaur. Its twisting passages were navigated by Theseus with Ariadne’s thread.','Maze · Thread · Daedalus'],
['elysium','Elysium','Places','Uncommon','Fields of the Blessed','wheat','Forest green','Elysium is a blessed afterlife described in Greek tradition. Its peaceful fields stand apart from the darker regions of the dead.','Fields · Peace · Afterlife']
];
export const cards=entries.map((c,i)=>({id:c[0],setId:'olympus',name:c[1],category:c[2],rarity:c[3],subtitle:c[4],symbol:c[5],palette:c[6].toLowerCase().replaceAll(' ','-'),description:c[7],associations:c[8],number:i+1}));
export const weights={Common:45,Uncommon:30,Rare:17,Epic:6,Legendary:2};
export const treatments = [
  {name:'Standard',copies:1,description:'A clean frame with engraved symbols.'},
  {name:'Adorned',copies:15,description:'Engraved frame lines and Greek key decoration.'},
  {name:'Gilded',copies:30,description:'A gilded frame with metallic detailing.'},
  {name:'Divine',copies:50,description:'An elaborate precious-metal frame, radiant engraving and a subtle shimmer.'}
];
export function treatment(count){return treatments.findLast(t=>count>=t.copies)?.name||'Standard'}
export function nextTreatment(count){return treatments.find(t=>count<t.copies)||null}
export function copyResult(before,after){return {before,after,isNew:before===0,treatmentUnlocked:treatment(after)!==treatment(before)?treatment(after):null}}
export function pullCard(random=Math.random){let n=random()*100;for(const [rarity,weight] of Object.entries(weights)){n-=weight;if(n<0){const pool=cards.filter(c=>c.rarity===rarity);return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))]}}return cards[0]}
export function makePack(random=Math.random){return Array.from({length:5},()=>({id:pullCard(random).id,result:null}))}
export function addCopy(owned,id){if(!cards.some(c=>c.id===id))throw new Error('Unknown card');const before=owned[id]||0;if(!Number.isSafeInteger(before)||before>=Number.MAX_SAFE_INTEGER)throw new Error('Invalid copy count');const after=before+1;return {owned:{...owned,[id]:after},result:copyResult(before,after)}}
export function cleanSave(raw){
  const owned={};for(const c of cards){const n=raw?.owned?.[c.id];if(Number.isSafeInteger(n)&&n>0)owned[c.id]=n}
  let pack=null;
  if(Array.isArray(raw?.pack)&&raw.pack.length===5&&raw.pack.every(p=>cards.some(c=>c.id===p?.id))){
    pack=raw.pack.map(p=>({id:p.id,result:p.result&&Number.isSafeInteger(p.result.after)&&p.result.after>0?copyResult(p.result.after-1,p.result.after):null}));
  }
  return {version:2,owned,pack};
}
