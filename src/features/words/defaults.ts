import { LOCALES, type Locale } from "@/i18n/config";
import type { Word } from "./word";

/**
 * The words the code brings along – the first content of Content → Words,
 * and what is played with while the database is out of reach. Things with an
 * outline: they have to be found in a tangle of lines.
 *
 * The same things in the same order in every language (a test counts them).
 */
const list = (text: string) => text.trim().split(/\s*,\s*/);

export const WORD_LISTS: Record<Locale, string[]> = {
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
};

export const DEFAULT_WORDS: Word[] = WORD_LISTS[LOCALES[0]].map((_, i) =>
  Object.fromEntries(LOCALES.map((locale) => [locale, WORD_LISTS[locale][i]]))
);
