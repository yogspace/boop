import { LOCALES, type Locale } from "@/i18n/config";
import { DIFFICULTIES, type Difficulty, type Word } from "./word";

/**
 * The words the code brings along – the first content of Content → Words,
 * and what is played with while the database is out of reach. Things with an
 * outline: they have to be found in a tangle of lines.
 *
 * The same things in the same order in every language (a test counts them).
 */
const list = (text: string) => text.trim().split(/\s*,\s*/);

export const WORD_LISTS: Record<Difficulty, Record<Locale, string[]>> = {
  normal: {
    de: list(`
    Schnecke, Fisch, Wal, Hai, Krake, Qualle, Seepferdchen, Krebs, Schildkröte, Pinguin,
    Ente, Schwan, Eule, Flamingo, Papagei, Hahn, Storch, Fledermaus, Schmetterling, Biene,
    Spinne, Raupe, Ameise, Maus, Katze, Hund, Hase, Igel, Fuchs, Schaf,
    Schwein, Kuh, Pferd, Elefant, Giraffe, Löwe, Känguru, Kamel, Krokodil, Schlange,
    Dinosaurier, Drache, Einhorn, Meerjungfrau, Gespenst, Roboter, Schneemann, Hexe, Pirat, Clown,
    Apfel, Birne, Banane, Kirsche, Erdbeere, Ananas, Zitrone, Karotte, Pilz, Mais,
    Brezel, Spiegelei, Pommes, Pizza, Hamburger, Eis am Stiel, Eistüte, Torte, Donut, Käse,
    Tasse, Teekanne, Flasche, Weinglas, Gabel, Löffel, Messer, Pfanne, Kochtopf, Toaster,
    Haus, Zelt, Burg, Leuchtturm, Windmühle, Kirche, Brücke, Iglu, Pyramide, Eiffelturm,
    Auto, Bus, Traktor, Fahrrad, Motorrad, Roller, Zug, Segelboot, U-Boot, Flugzeug,
    Hubschrauber, Heißluftballon, Ufo, Fallschirm, Schlitten, Kinderwagen, Bagger, Anker, Baum, Tanne,
    Palme, Kaktus, Blume, Tulpe, Kleeblatt, Blatt, Berg, Vulkan, Insel, Welle,
    Sonne, Mond, Stern, Wolke, Regenbogen, Blitz, Schneeflocke, Regenschirm, Tornado, Feuer,
    Hut, Krone, Brille, Schuh, Stiefel, Socke, Hose, Kleid, Handschuh, Schal,
    Rucksack, Koffer, Handtasche, Ring, Armbanduhr, Zahnbürste, Kamm, Schere, Hammer, Säge,
    Schlüssel, Schloss, Kerze, Glühbirne, Lampe, Stuhl, Sofa, Bett, Badewanne, Toilette,
    Leiter, Besen, Eimer, Gießkanne, Buch, Brief, Bleistift, Pinsel, Wecker, Telefon,
    Fernseher, Kamera, Mikrofon, Kopfhörer, Gitarre, Geige, Trompete, Trommel, Glocke, Herz,
    Hand, Fuß, Auge, Nase, Ohr, Zahn, Knochen, Schnurrbart, Fußball, Tennisschläger,
    Pokal, Schaukel, Rutsche, Drachen, Luftballon, Geschenk, Würfel, Magnet, Angel, Schatzkiste
  `),
    en: list(`
    Snail, Fish, Whale, Shark, Octopus, Jellyfish, Seahorse, Crab, Turtle, Penguin,
    Duck, Swan, Owl, Flamingo, Parrot, Rooster, Stork, Bat, Butterfly, Bee,
    Spider, Caterpillar, Ant, Mouse, Cat, Dog, Rabbit, Hedgehog, Fox, Sheep,
    Pig, Cow, Horse, Elephant, Giraffe, Lion, Kangaroo, Camel, Crocodile, Snake,
    Dinosaur, Dragon, Unicorn, Mermaid, Ghost, Robot, Snowman, Witch, Pirate, Clown,
    Apple, Pear, Banana, Cherry, Strawberry, Pineapple, Lemon, Carrot, Mushroom, Corn,
    Pretzel, Fried egg, French fries, Pizza, Hamburger, Popsicle, Ice cream cone, Cake, Donut, Cheese,
    Cup, Teapot, Bottle, Wine glass, Fork, Spoon, Knife, Frying pan, Cooking pot, Toaster,
    House, Tent, Castle, Lighthouse, Windmill, Church, Bridge, Igloo, Pyramid, Eiffel Tower,
    Car, Bus, Tractor, Bicycle, Motorbike, Scooter, Train, Sailing boat, Submarine, Airplane,
    Helicopter, Hot-air balloon, Ufo, Parachute, Sled, Stroller, Excavator, Anchor, Tree, Fir tree,
    Palm tree, Cactus, Flower, Tulip, Clover, Leaf, Mountain, Volcano, Island, Wave,
    Sun, Moon, Star, Cloud, Rainbow, Lightning, Snowflake, Umbrella, Tornado, Fire,
    Hat, Crown, Glasses, Shoe, Boot, Sock, Trousers, Dress, Glove, Scarf,
    Backpack, Suitcase, Handbag, Ring, Wristwatch, Toothbrush, Comb, Scissors, Hammer, Saw,
    Key, Padlock, Candle, Light bulb, Lamp, Chair, Sofa, Bed, Bathtub, Toilet,
    Ladder, Broom, Bucket, Watering can, Book, Letter, Pencil, Paintbrush, Alarm clock, Telephone,
    Television, Camera, Microphone, Headphones, Guitar, Violin, Trumpet, Drum, Bell, Heart,
    Hand, Foot, Eye, Nose, Ear, Tooth, Bone, Moustache, Football, Tennis racket,
    Trophy, Swing, Slide, Kite, Balloon, Gift, Dice, Magnet, Fishing rod, Treasure chest
  `),
  },
  // Places, people, moods: no outline that says it all.
  hard: {
    de: list(`
      Achterbahn, Zirkus, Bauernhof, Spielplatz, Flughafen, Krankenhaus, Schwimmbad, Bibliothek, Supermarkt, Baustelle,
      Astronaut, Feuerwehr, Zahnarzt, Friseur, Koch, Zauberer, Ritter, Vampir, Mumie, Zombie,
      Detektiv, Taucher, Bergsteiger, Ballerina, Braut, König, Riese, Teufel, Weihnachtsmann, Osterhase,
      Hochzeit, Geburtstag, Picknick, Lagerfeuer, Schneeballschlacht, Urlaub, Stau, Mondlandung, Sonnenuntergang, Gewitter,
      Erdbeben, Lawine, Wasserfall, Wüste, Dschungel, Nordpol, Sonnensystem, Milchstraße, Schwarzes Loch, Schatten,
      Traum, Albtraum, Liebe, Angst, Musik, Zeit, Glück, Frieden, Hunger, Langeweile,
      Winter, Frühling, Sommer, Herbst, Kopfschmerzen, Sonnenbrand, Muskelkater, Schluckauf, Gänsehaut, Ohrwurm,
      Handstand, Purzelbaum, Seiltänzer, Tauziehen, Yoga, Skispringen, Marathon, Boxkampf, Surfen, Karaoke,
      Staubsauger, Waschmaschine, Rolltreppe, Aufzug, Ampel, Kreisverkehr, Riesenrad, Labyrinth, Vogelscheuche, Flaschenpost,
      Kuckucksuhr, Sanduhr, Mausefalle, Spinnennetz, Kartenhaus, Sandburg, Baumhaus, Bienenstock, Ameisenhaufen, Aquarium
  `),
    en: list(`
      Roller coaster, Circus, Farm, Playground, Airport, Hospital, Swimming pool, Library, Supermarket, Building site,
      Astronaut, Fire brigade, Dentist, Hairdresser, Chef, Wizard, Knight, Vampire, Mummy, Zombie,
      Detective, Diver, Mountaineer, Ballerina, Bride, King, Giant, Devil, Santa Claus, Easter Bunny,
      Wedding, Birthday, Picnic, Campfire, Snowball fight, Holiday, Traffic jam, Moon landing, Sunset, Thunderstorm,
      Earthquake, Avalanche, Waterfall, Desert, Jungle, North Pole, Solar system, Milky Way, Black hole, Shadow,
      Dream, Nightmare, Love, Fear, Music, Time, Luck, Peace, Hunger, Boredom,
      Winter, Spring, Summer, Autumn, Headache, Sunburn, Sore muscles, Hiccups, Goosebumps, Earworm,
      Handstand, Somersault, Tightrope walker, Tug-of-war, Yoga, Ski jumping, Marathon, Boxing match, Surfing, Karaoke,
      Vacuum cleaner, Washing machine, Escalator, Lift, Traffic light, Roundabout, Ferris wheel, Maze, Scarecrow, Message in a bottle,
      Cuckoo clock, Hourglass, Mousetrap, Cobweb, House of cards, Sandcastle, Tree house, Beehive, Anthill, Aquarium
  `),
  },
};

export const DEFAULT_WORDS: Word[] = DIFFICULTIES.flatMap((difficulty) =>
  WORD_LISTS[difficulty][LOCALES[0]].map((_, i) => ({
    ...Object.fromEntries(
      LOCALES.map((locale) => [locale, WORD_LISTS[difficulty][locale][i]])
    ),
    difficulty,
  }))
);
