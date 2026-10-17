import type { Story } from '../../types';

export const theseus: Story = {
  id: 'theseus',
  title: 'Theseus & the Labyrinth',
  premise: 'Every few years Athens sends young people to Crete to be fed to a monster. This time a prince volunteers.',
  core: ['theseus', 'minotaur', 'labyrinth'],
  supporting: ['poseidon', 'apollo', 'delphi', 'aphrodite'],
  endings: [
    { id: 'black-sail', title: 'The Black Sail', hint: 'Finish the quest and sail home, with nothing more than your own wits.', needs: [] },
    { id: 'swift-sea', title: 'A Fair Wind', hint: 'Ask the sea for something on the voyage home.', needs: [['poseidon']] },
    { id: 'ship', title: 'The Ship That Stayed', hint: 'Give thanks to the god of the lyre.', needs: [['apollo']] },
  ],
  start: 'tribute',
  scenes: [
    {
      id: 'tribute',
      title: 'The Tribute',
      cards: ['theseus', 'delphi'],
      text: [
        'Athens owes a debt to King Minos of Crete. Every few years a black-sailed ship takes seven young men and seven young women across the sea. They are shut into the Labyrinth, a maze with a monster at its heart, and none come back.',
        'Theseus is a prince of Athens, newly arrived in his father’s city. When the ship is loaded he steps forward and says he will go as one of the seven. His father, King Aegeus, cannot talk him out of it.',
      ],
      lore: 'The tribute is told by Plutarch (Life of Theseus) and Apollodorus. The interval varies by source: every year, every nine years, or every eight. Minos demanded it as payment for the death of his son Androgeos in Athens.',
      choices: [
        { label: 'Ask the oracle before you leave.', next: 'oracle', requires: ['delphi'] },
        { label: 'Board the ship.', next: 'ship-out' },
      ],
    },
    {
      id: 'oracle',
      title: 'The Oracle’s Advice',
      cards: ['delphi', 'aphrodite'],
      text: [
        'At Delphi the priestess does not say whether you will live. She tells you something odder: take Aphrodite as your guide.',
        'You do not know what a goddess of love has to do with a monster in a maze. But you do not argue with Delphi.',
      ],
      lore: 'In Plutarch the oracle tells Theseus to choose Aphrodite as his guide. He sacrifices a she-goat to her by the sea, and the animal turns into a he-goat. This is the origin of her title Epitragia, “of the he-goat”.',
      choices: [
        { label: 'Make a sacrifice on the shore.', next: 'aphrodite-shore', requires: ['aphrodite'] },
        { label: 'Board the ship.', next: 'ship-out' },
      ],
    },
    {
      id: 'aphrodite-shore',
      title: 'The Goat on the Shore',
      cards: ['aphrodite', 'theseus'],
      text: [
        'You sacrifice a she-goat on the beach. When the smoke clears, the animal on the altar is a he-goat, and it is looking straight at you.',
        'The sailors say nothing. Some of them touch the black hull for luck as you climb aboard.',
      ],
      lore: 'This detail is Plutarch’s, and he is not sure what to make of it. It is a story about a name, a cult title that needed an explanation.',
      choices: [{ label: 'Set out for Crete.', next: 'ship-out' }],
    },
    {
      id: 'ship-out',
      title: 'Black Sails',
      cards: ['theseus', 'poseidon'],
      text: [
        'Before the ship leaves, Aegeus hands the captain a second sail, white as milk. If his son lives, the ship is to come home under it. If not, the black one will do. He wants to know the answer from the harbor wall.',
        'On the voyage, King Minos himself is aboard. He is a man used to being obeyed, and he takes a cruel interest in the boy who claims to be Aegeus’s heir.',
        'Minos pulls a gold ring from his finger and throws it into the waves. “If you are the son of a god,” he says, “fetch it.”',
      ],
      lore: 'In Plutarch, Aegeus gives the crew the white sail. The ring challenge comes from the poet Bacchylides, who says Theseus is the son of Poseidon, while the Athenian tradition says Aegeus is his father. Greek heroes often had a human father and a divine one.',
      choices: [
        { label: 'Dive in, and call on your father.', next: 'ring', requires: ['poseidon'] },
        { label: 'Hold your tongue and endure the king’s mockery.', next: 'ariadne' },
      ],
    },
    {
      id: 'ring',
      title: 'The Ring from the Deep',
      cards: ['poseidon', 'theseus'],
      text: [
        'You jump from the deck, and the sea closes over you. It is cold, and then it is not. A pale shape glides past: the daughters of Nereus, who bring you down to a hall under the waves.',
        'Poseidon’s wife gives you a purple robe and a crown of roses. Minos’s ring is already in your hand. When you climb back on deck, perfectly dry, the king has nothing to say.',
      ],
      lore: 'Bacchylides (Ode 17) tells it this way: Amphitrite gives Theseus a robe and a wreath, and the ring is returned unharmed. Poseidon is the sea god, and his trident is his emblem. It is a dazzling story, and it hardly matters to the Minotaur plot, which is why later tellers often cut it.',
      choices: [{ label: 'Land on Crete.', next: 'ariadne' }],
    },
    {
      id: 'ariadne',
      title: 'The Princess’s Thread',
      cards: ['theseus', 'labyrinth'],
      text: [
        'On Crete the prisoners are paraded before the court. Among the watching faces is Ariadne, Minos’s daughter, and she looks at you for much longer than she should.',
        'That night she finds you. She has a ball of thread and a plan. Tie one end at the door, she says, and unwind it as you go. The Labyrinth was built by Daedalus, and only a thread can beat his work.',
        'In return, she wants you to take her away from Crete when it is done.',
      ],
      lore: 'The thread is the most famous detail of the myth, and it is not in Homer or Hesiod. Apollodorus has Ariadne give Theseus the thread on the advice of Daedalus. The English word “clue” comes from “clew”, a ball of thread, and its modern sense traces back to this story.',
      choices: [{ label: 'Tie the thread and step into the maze.', next: 'maze' }],
    },
    {
      id: 'maze',
      title: 'The Maze',
      cards: ['labyrinth', 'theseus'],
      text: [
        'The corridors are all the same height, all the same width, and they bend at angles that feel almost right. Within a hundred paces you have lost any sense of north.',
        'You keep walking, one hand on the thread. Now and then you hear a sound from ahead, low and wet, like a bull breathing in its sleep.',
      ],
      lore: 'No ancient source describes the Labyrinth’s layout beyond “a place you cannot get out of”. Daedalus built it. The palace at Knossos, with its many rooms and its double axe (labrys), may be where the word came from.',
      choices: [{ label: 'Follow the sound.', next: 'minotaur-fight' }],
    },
    {
      id: 'minotaur-fight',
      title: 'The Monster at the Center',
      cards: ['minotaur', 'theseus'],
      text: [
        'The Minotaur is bigger than you expected, and it is not asleep. It is the son of Minos’s queen and a bull that came out of the sea, and it has lived all its life in the dark.',
        'You fight bare-handed, because there is no room for anything else. It rushes you and you roll, and it hits the wall. You are on its back before it turns, and you do not let go until it stops moving.',
        'Then you pick up the thread and follow it out.',
      ],
      lore: 'Some versions give Theseus a sword, and in vase paintings he usually has one. Others have him fight with his fists. The Minotaur’s name, “Bull of Minos”, is the only name it has. Its mother Pasiphaë was cursed to love the bull that Minos failed to sacrifice to Poseidon.',
      choices: [{ label: 'Leave Crete, with Ariadne and the fourteen.', next: 'homeward' }],
    },
    {
      id: 'homeward',
      title: 'The Way Home',
      cards: ['theseus', 'poseidon', 'apollo'],
      text: [
        'You sail by night, quickly, before Minos can raise the alarm. Somewhere on the way, at an island called Naxos, Ariadne is left behind. The tellers do not agree why. In one, you simply forget her. In another, the god Dionysus claims her as his bride.',
        'You are heavy with it. You are thinking of her as the coast of Attica rises from the sea, and you do not think about the sail at all.',
      ],
      lore: 'Naxos is where nearly every version has Ariadne and Theseus part. Plutarch lists several explanations, including a god’s command, and a dream. In Homer she dies on Dia by Artemis’s arrow, on Dionysus’s word. It is one of the few places where the myth lets its hero fail at something small.',
      choices: [
        { label: 'Ask the sea to be quick.', next: 'end-swift-sea', requires: ['poseidon'] },
        { label: 'Stop at Delos to thank Apollo.', next: 'end-ship', requires: ['apollo'] },
        { label: 'Sail straight for Athens.', next: 'end-black-sail' },
      ],
    },
    {
      id: 'end-black-sail',
      title: 'The Black Sail',
      ending: 'black-sail',
      cards: ['theseus'],
      text: [
        'Aegeus has been on the wall every day since you left. When the ship shows on the horizon he sees black cloth, and he does not wait to learn what it means.',
        'He throws himself from the rock. By the time you reach the harbor, you are a king and an orphan on the same afternoon. The water he died in is still called the Aegean.',
      ],
      lore: 'This is the best-known ending, and it is in Plutarch and Apollodorus. Apollodorus has Aegeus jump from the Acropolis. The Aegean Sea is traditionally named for him. The forgotten sail is a cruel kind of irony: Theseus killed a monster with his bare hands and lost his father to a piece of cloth.',
    },
    {
      id: 'end-swift-sea',
      title: 'A Fair Wind',
      ending: 'swift-sea',
      cards: ['poseidon', 'theseus'],
      text: [
        'You call on the sea, and it answers. The wind swings round to the stern and pushes the ship so fast that the oars are not needed. The coast comes up out of the haze like a held breath.',
        'Halfway into the harbor, a sailor shouts: the white sail is still in its bag. You are down the deck in four strides, tearing at the black cloth, with the wall already in sight.',
        'A small gray figure on the wall waves, then falls to his knees. Aegeus lives, and Athens has a king.',
      ],
      lore: 'This ending is the story’s own invention. In every ancient source Aegeus dies. It plays on the parentage given in some traditions, in which Theseus is the son of Poseidon, and the sea owes him a favor.',
    },
    {
      id: 'end-ship',
      title: 'The Ship That Stayed',
      ending: 'ship',
      cards: ['apollo', 'theseus'],
      text: [
        'On the island of Delos you give thanks to Apollo. The young people you saved link arms and dance a slow, winding step that looks like the Labyrinth. It is still danced on that island long afterward.',
        'The black-sailed ship is kept in Athens. When its planks rot, the Athenians replace them, one by one, until nothing of the original remains.',
        'Was it still the same ship? Philosophers argued about it for centuries. The people of Athens, who sailed it to Delos every year, would have said yes.',
      ],
      lore: 'Plutarch is the source for both the Delos dance (the “crane dance”, geranos) and the preserved ship, which the Athenians kept in service until the time of Demetrius of Phalerum. He is also the source of the puzzle now called the Ship of Theseus. Delos was sacred to Apollo, and Athens sent a sacred embassy there each year.',
    },
  ],
};
