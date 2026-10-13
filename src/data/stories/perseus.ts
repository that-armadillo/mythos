import type { Story } from '../../types';

export const perseus: Story = {
  id: 'perseus',
  title: 'Perseus & Medusa',
  premise: 'A king fears a prophecy, and his grandson sets out to bring home the head of a Gorgon.',
  core: ['perseus', 'medusa', 'sandals'],
  supporting: ['athena', 'hermes', 'aegis', 'pegasus', 'poseidon', 'zeus'],
  endings: [
    { id: 'return', title: 'The Hero’s Return', hint: 'Finish the quest with only your own courage.', needs: [] },
    { id: 'gifts', title: 'Gifts of the Gods', hint: 'Accept help from the gods, and use a shield.', needs: [['athena', 'hermes'], ['aegis']] },
    { id: 'born', title: 'Born of Blood', hint: 'Watch what rises from Medusa.', needs: [['pegasus']] },
  ],
  start: 'prophecy',
  scenes: [
    {
      id: 'prophecy',
      title: 'The Prophecy',
      cards: ['zeus'],
      text: [
        'King Acrisius of Argos has no son. He travels to Delphi and asks the oracle how that might change. The answer is not the one he wanted: his daughter Danaë will have a son, and that son will kill him.',
        'Acrisius does what frightened kings do. He shuts Danaë away in a bronze chamber where no man can reach her. But a locked room has never stopped the gods.',
      ],
      lore: 'This is the version told by Apollodorus (Library, book 2). Where Danaë was kept varies: a bronze chamber, an underground room, or a tower. The motif of a prophecy that causes the very thing it is meant to prevent is common in Greek stories. Oedipus is the most famous example.',
      choices: [
        { label: 'Ask who fathered the child.', next: 'zeus-rain', requires: ['zeus'] },
        { label: 'Follow the king’s next decision.', next: 'chest' },
      ],
    },
    {
      id: 'zeus-rain',
      title: 'The Golden Rain',
      cards: ['zeus'],
      text: [
        'Zeus has noticed Danaë. He comes to her as a shower of gold, pouring through the roof of her prison and gathering in her lap.',
        'In time she bears a boy and names him Perseus. Hiding a child in a bronze room is not easy for long.',
      ],
      lore: 'The golden rain is the best-known detail of this myth and a favorite subject of later European painting. Zeus appears in many forms in these stories, usually to get past some barrier. Perseus is one of several heroes he fathers.',
      choices: [{ label: 'Hear what Acrisius does when he finds out.', next: 'chest' }],
    },
    {
      id: 'chest',
      title: 'Cast Upon the Sea',
      cards: ['poseidon'],
      text: [
        'Acrisius hears a child crying in the bronze room, and he is afraid to kill his own grandchild with his own hands. Killing kin brings divine anger down on a house. So he builds a wooden chest, seals Danaë and the boy inside, and throws it into the sea.',
        'The chest drifts for days on open water. Inside, Danaë sings to her son in the dark.',
      ],
      lore: 'Putting a baby in a chest or basket on the water is an old story-pattern. Moses is the best-known parallel, though the stories are not directly linked. Acrisius avoids spilling kin blood only on a technicality, which fits the Greek horror of killing family.',
      choices: [
        { label: 'Pray to the lord of the sea.', next: 'poseidon-calm', requires: ['poseidon'] },
        { label: 'Wait for the tide to decide.', next: 'polydectes' },
      ],
    },
    {
      id: 'poseidon-calm',
      title: 'A Quiet Sea',
      cards: ['poseidon'],
      text: [
        'The wind drops and the waves settle. For one long afternoon the water is as flat as a tabletop, and the chest slides toward an island on the horizon as if it were being pulled.',
        'Poseidon does not speak. But sailors know the sea has moods, and they know to be grateful when it is kind.',
      ],
      lore: 'The ancient sources do not name Poseidon as the rescuer. In Apollodorus the chest simply washes up on Seriphos and a fisherman named Dictys pulls it ashore. This scene is the story’s own embellishment.',
      choices: [{ label: 'Step onto the shore of Seriphos.', next: 'polydectes' }],
    },
    {
      id: 'polydectes',
      title: 'The Rash Promise',
      cards: ['perseus'],
      text: [
        'The chest lands on Seriphos, and Dictys the fisherman takes the two strangers in. Years pass. Perseus grows up strong and proud, and Danaë grows beautiful enough to catch the eye of the island’s king, Polydectes.',
        'Polydectes wants Danaë, and Perseus is in his way. At a feast where every guest owes the king a gift, Perseus says that he would give anything, even the head of the Gorgon Medusa. The king smiles. That is exactly the gift he asks for.',
      ],
      lore: 'In Apollodorus, Polydectes asks for horses from each guest. Perseus has none, speaks hastily, and is held to his words. Medusa was the only mortal Gorgon. Her two sisters, Stheno and Euryale, were immortal. That is why she, and not they, could be killed.',
      choices: [{ label: 'Keep your word and set out.', next: 'graiae' }],
    },
    {
      id: 'graiae',
      title: 'The Gray Women',
      cards: ['perseus', 'sandals', 'athena', 'hermes'],
      text: [
        'Perseus does not know where the Gorgons live. Hermes and Athena, the tellers say, put him on the road and point toward the Graiae, three old women who share a single eye and a single tooth between them.',
        'He waits until one passes the eye to another, and then he takes it. Blind and helpless, the Graiae tell him how to find the nymphs who keep what he needs: a pair of winged sandals, a bag to carry the head, and a cap that makes its wearer invisible.',
        'The sandals fit as though they were made for him. He rises a hand’s breadth off the ground, and then a good deal higher.',
      ],
      lore: 'In the oldest surviving accounts, the Graiae (“the Old Women”) are sisters of the Gorgons. Hesiod mentions them in the Theogony. Winged sandals are Hermes’s signature, which is why the Sandals card sits so close to him. In Apollodorus Hermes also lends Perseus a curved sword of adamant, the harpe.',
      choices: [
        { label: 'Speak to the gods who guided you.', next: 'gods-blessing', requires: ['athena', 'hermes'] },
        { label: 'Fly toward the Gorgons’ island.', next: 'lair' },
      ],
    },
    {
      id: 'gods-blessing',
      title: 'The Gods Lend a Hand',
      cards: ['athena', 'hermes', 'aegis'],
      text: [
        'Hermes hands you a curved sword that will not break. Athena stands beside him, and says that to look at Medusa is to be turned to stone. What you need is not courage but a way not to look.',
        'She holds out a shield polished like a mirror. In it, the world is reversed and harmless.',
      ],
      lore: 'The mirror-bright shield is in Apollodorus and Ovid. In Homer, Athena’s own aegis, a goatskin ornamented with the Gorgon’s head, is something different. The Aegis card here stands in for the shield. Athena later fixes Medusa’s head to her aegis, so the two objects end up joined.',
      choices: [
        { label: 'Take the shield and use its reflection.', next: 'reflection', requires: ['aegis'] },
        { label: 'Take the sword, and trust your hearing.', next: 'lair' },
      ],
    },
    {
      id: 'lair',
      title: 'The Island of the Gorgons',
      cards: ['medusa'],
      text: [
        'The island is full of stone figures: men, deer, and a goat caught mid-leap. Each of them looked once and never looked away.',
        'You find Medusa asleep, her hair a mass of snakes that stir even as she dreams. You turn your face away, listen to the sound of her breathing, and bring the sword down.',
      ],
      lore: 'Every ancient version has Perseus avoid her gaze. They differ on how: a reflection, Athena guiding his hand, or the cap that makes him invisible. The stone-figure details come from Ovid’s Metamorphoses, which has the most graphic telling. Greek vases show a more varied Medusa than the later “beautiful monster”, often with a wide, grinning face.',
      choices: [{ label: 'Put the head in the bag and take off.', next: 'blind-strike' }],
    },
    {
      id: 'blind-strike',
      title: 'A Blind Blow',
      cards: ['medusa', 'pegasus'],
      text: [
        'The sword goes through, and Medusa’s sisters wake screaming. With the head in the bag and the cap on your brow, you slip away on the winged sandals while the Gorgons search the air for you and find nothing.',
        'Behind you, something rises from the place where she fell.',
      ],
      lore: 'Hesiod (Theogony) says that Pegasus and his brother Chrysaor were born from Medusa’s neck as she died. Their father was Poseidon.',
      choices: [
        { label: 'Turn and look at what rose from the blood.', next: 'end-born', requires: ['pegasus'] },
        { label: 'Fly home to Seriphos.', next: 'end-return' },
      ],
    },
    {
      id: 'reflection',
      title: 'Seen in the Shield',
      cards: ['medusa', 'aegis', 'pegasus'],
      text: [
        'You walk backward across the island with your eyes on the shield. In its bright surface Medusa is only a shape, small and strange. You see where her neck is, and you swing.',
        'It is a clean stroke. The head goes into the bag, the cap goes on, and the Gorgons are still waking when you are far above the sea.',
        'Behind you, something rises from the place where she fell.',
      ],
      lore: 'The reflected strike is the version most often shown in later art. It turns a problem of nerve into one of cleverness, which is what Athena tends to stand for.',
      choices: [
        { label: 'Turn and look at what rose from the blood.', next: 'end-born', requires: ['pegasus'] },
        { label: 'Fly home to Seriphos.', next: 'end-gifts' },
      ],
    },
    {
      id: 'end-return',
      title: 'The Hero’s Return',
      ending: 'return',
      cards: ['perseus', 'medusa'],
      text: [
        'You land on Seriphos and walk into the king’s hall. Polydectes laughs when he sees the bag. Then you open it, and the laughing stops forever. His court is turned to stone where they stand.',
        'Danaë is safe. You never wanted a throne, and you hand the island to Dictys, the fisherman who took you in.',
        'Years later, at games in a distant city, a discus thrown by you drifts into the crowd and kills an old man. It is Acrisius, and the prophecy is fulfilled after all.',
      ],
      lore: 'Acrisius’s death by discus is in Apollodorus. Perseus is deeply upset and, to avoid ruling the city of his grandfather, swaps kingdoms with a cousin. The theme of the story is that the harder you try to dodge fate, the more likely you are to walk into it.',
    },
    {
      id: 'end-gifts',
      title: 'Gifts of the Gods',
      ending: 'gifts',
      cards: ['perseus', 'athena', 'hermes', 'aegis'],
      text: [
        'You return the winged sandals, the cap and the bag to Hermes, who passes them on to the nymphs. Medusa’s head you give to Athena, who fixes it to the middle of her aegis.',
        'There it stays: the face of terror, put to work as a shield. Athens will paint it on its armor for centuries.',
        'Perseus brought back his prize, and he knows it was never only his own. That is not weakness, but something the old stories insist on: heroes win with help.',
      ],
      lore: 'Returning the borrowed items is in Apollodorus. The Gorgoneion, a face of Medusa, was used by the Greeks as a protective emblem on shields, buildings and doors. It is one of the most common images in Greek art.',
    },
    {
      id: 'end-born',
      title: 'Born of Blood',
      ending: 'born',
      cards: ['pegasus', 'poseidon', 'perseus'],
      text: [
        'A winged horse, white as sea foam, climbs out of the blood and shakes out its wings. This is Pegasus, son of Poseidon and Medusa, and the sky is his from the first moment.',
        'Later, on the road home, you will see a girl chained to a rock above the sea. Her name is Andromeda, and the sea-monster Poseidon sent against her mother’s kingdom is on its way. You will meet it with the sword in your hand.',
        'Of all that you carried home, it is the horse that outlives the hero. Pegasus goes on to the stars, and the Muses’ mountain, where poets drink from the spring his hoof opened.',
      ],
      lore: 'Pegasus carrying Perseus is a later tradition. In Ovid, the winged sandals do the flying. Andromeda’s rescue is in Ovid and Apollodorus: Cassiopeia boasted that her daughter was lovelier than the sea nymphs, and Poseidon sent a monster to punish the kingdom. The spring on Mount Helicon, Hippocrene, was said to have been opened by Pegasus’s hoof.',
    },
  ],
};
