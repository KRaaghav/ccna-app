// Heroicons v2. Each icon is imported from its own file so only these end up in
// the bundle. Outline = default/inactive, solid = active/selected.

import React from 'react';
import AcademicCapO from 'react-native-heroicons/outline/AcademicCapIcon';
import ArrowDownTrayO from 'react-native-heroicons/outline/ArrowDownTrayIcon';
import ArrowPathO from 'react-native-heroicons/outline/ArrowPathIcon';
import ArrowRightO from 'react-native-heroicons/outline/ArrowRightIcon';
import ArrowsRightLeftO from 'react-native-heroicons/outline/ArrowsRightLeftIcon';
import ArrowUpTrayO from 'react-native-heroicons/outline/ArrowUpTrayIcon';
import ArrowUturnLeftO from 'react-native-heroicons/outline/ArrowUturnLeftIcon';
import BeakerO from 'react-native-heroicons/outline/BeakerIcon';
import BellO from 'react-native-heroicons/outline/BellIcon';
import BoltO from 'react-native-heroicons/outline/BoltIcon';
import BookmarkO from 'react-native-heroicons/outline/BookmarkIcon';
import BookOpenO from 'react-native-heroicons/outline/BookOpenIcon';
import CalculatorO from 'react-native-heroicons/outline/CalculatorIcon';
import CalendarDaysO from 'react-native-heroicons/outline/CalendarDaysIcon';
import ChartBarO from 'react-native-heroicons/outline/ChartBarIcon';
import ChatBubbleLeftRightO from 'react-native-heroicons/outline/ChatBubbleLeftRightIcon';
import CheckO from 'react-native-heroicons/outline/CheckIcon';
import CheckCircleO from 'react-native-heroicons/outline/CheckCircleIcon';
import ChevronDownO from 'react-native-heroicons/outline/ChevronDownIcon';
import ChevronRightO from 'react-native-heroicons/outline/ChevronRightIcon';
import ChevronUpO from 'react-native-heroicons/outline/ChevronUpIcon';
import CircleStackO from 'react-native-heroicons/outline/CircleStackIcon';
import ClipboardDocumentCheckO from 'react-native-heroicons/outline/ClipboardDocumentCheckIcon';
import ClockO from 'react-native-heroicons/outline/ClockIcon';
import CodeBracketO from 'react-native-heroicons/outline/CodeBracketIcon';
import Cog6ToothO from 'react-native-heroicons/outline/Cog6ToothIcon';
import CommandLineO from 'react-native-heroicons/outline/CommandLineIcon';
import CpuChipO from 'react-native-heroicons/outline/CpuChipIcon';
import DevicePhoneMobileO from 'react-native-heroicons/outline/DevicePhoneMobileIcon';
import DocumentTextO from 'react-native-heroicons/outline/DocumentTextIcon';
import ExclamationTriangleO from 'react-native-heroicons/outline/ExclamationTriangleIcon';
import FireO from 'react-native-heroicons/outline/FireIcon';
import FlagO from 'react-native-heroicons/outline/FlagIcon';
import GlobeAltO from 'react-native-heroicons/outline/GlobeAltIcon';
import HomeO from 'react-native-heroicons/outline/HomeIcon';
import InformationCircleO from 'react-native-heroicons/outline/InformationCircleIcon';
import LightBulbO from 'react-native-heroicons/outline/LightBulbIcon';
import ListBulletO from 'react-native-heroicons/outline/ListBulletIcon';
import LockClosedO from 'react-native-heroicons/outline/LockClosedIcon';
import MapO from 'react-native-heroicons/outline/MapIcon';
import MoonO from 'react-native-heroicons/outline/MoonIcon';
import PaperAirplaneO from 'react-native-heroicons/outline/PaperAirplaneIcon';
import PauseO from 'react-native-heroicons/outline/PauseIcon';
import PlayO from 'react-native-heroicons/outline/PlayIcon';
import PuzzlePieceO from 'react-native-heroicons/outline/PuzzlePieceIcon';
import QuestionMarkCircleO from 'react-native-heroicons/outline/QuestionMarkCircleIcon';
import RectangleStackO from 'react-native-heroicons/outline/RectangleStackIcon';
import ServerStackO from 'react-native-heroicons/outline/ServerStackIcon';
import ShieldCheckO from 'react-native-heroicons/outline/ShieldCheckIcon';
import SparklesO from 'react-native-heroicons/outline/SparklesIcon';
import Squares2X2O from 'react-native-heroicons/outline/Squares2X2Icon';
import StarO from 'react-native-heroicons/outline/StarIcon';
import SunO from 'react-native-heroicons/outline/SunIcon';
import TrashO from 'react-native-heroicons/outline/TrashIcon';
import TrophyO from 'react-native-heroicons/outline/TrophyIcon';
import WifiO from 'react-native-heroicons/outline/WifiIcon';
import WrenchScrewdriverO from 'react-native-heroicons/outline/WrenchScrewdriverIcon';
import XCircleO from 'react-native-heroicons/outline/XCircleIcon';
import XMarkO from 'react-native-heroicons/outline/XMarkIcon';
import AcademicCapS from 'react-native-heroicons/solid/AcademicCapIcon';
import BookmarkS from 'react-native-heroicons/solid/BookmarkIcon';
import ChartBarS from 'react-native-heroicons/solid/ChartBarIcon';
import CheckCircleS from 'react-native-heroicons/solid/CheckCircleIcon';
import CommandLineS from 'react-native-heroicons/solid/CommandLineIcon';
import FireS from 'react-native-heroicons/solid/FireIcon';
import HomeS from 'react-native-heroicons/solid/HomeIcon';
import LightBulbS from 'react-native-heroicons/solid/LightBulbIcon';
import RectangleStackS from 'react-native-heroicons/solid/RectangleStackIcon';
import SparklesS from 'react-native-heroicons/solid/SparklesIcon';
import StarS from 'react-native-heroicons/solid/StarIcon';
import TrophyS from 'react-native-heroicons/solid/TrophyIcon';
import XCircleS from 'react-native-heroicons/solid/XCircleIcon';
import { useTheme } from '../../theme';

type IconComp = (p: { size?: number; color?: string; strokeWidth?: number }) => React.JSX.Element;

const ICONS = {
  academic: [AcademicCapO, AcademicCapS],
  download: [ArrowDownTrayO],
  refresh: [ArrowPathO],
  arrowRight: [ArrowRightO],
  swap: [ArrowsRightLeftO],
  upload: [ArrowUpTrayO],
  undo: [ArrowUturnLeftO],
  beaker: [BeakerO],
  bell: [BellO],
  bolt: [BoltO],
  bookmark: [BookmarkO, BookmarkS],
  book: [BookOpenO],
  calculator: [CalculatorO],
  calendar: [CalendarDaysO],
  chart: [ChartBarO, ChartBarS],
  chat: [ChatBubbleLeftRightO],
  check: [CheckO],
  checkCircle: [CheckCircleO, CheckCircleS],
  chevronDown: [ChevronDownO],
  chevronRight: [ChevronRightO],
  chevronUp: [ChevronUpO],
  database: [CircleStackO],
  clipboardCheck: [ClipboardDocumentCheckO],
  clock: [ClockO],
  code: [CodeBracketO],
  cog: [Cog6ToothO],
  terminal: [CommandLineO, CommandLineS],
  chip: [CpuChipO],
  phone: [DevicePhoneMobileO],
  document: [DocumentTextO],
  warning: [ExclamationTriangleO],
  fire: [FireO, FireS],
  flag: [FlagO],
  globe: [GlobeAltO],
  home: [HomeO, HomeS],
  info: [InformationCircleO],
  bulb: [LightBulbO, LightBulbS],
  list: [ListBulletO],
  lock: [LockClosedO],
  map: [MapO],
  moon: [MoonO],
  send: [PaperAirplaneO],
  pause: [PauseO],
  play: [PlayO],
  puzzle: [PuzzlePieceO],
  question: [QuestionMarkCircleO],
  cards: [RectangleStackO, RectangleStackS],
  server: [ServerStackO],
  shield: [ShieldCheckO],
  sparkles: [SparklesO, SparklesS],
  grid: [Squares2X2O],
  star: [StarO, StarS],
  sun: [SunO],
  trash: [TrashO],
  trophy: [TrophyO, TrophyS],
  wifi: [WifiO],
  wrench: [WrenchScrewdriverO],
  xCircle: [XCircleO, XCircleS],
  close: [XMarkO],
} satisfies Record<string, IconComp[]>;

export type IconName = keyof typeof ICONS;

export function Icon({
  name,
  size = 24,
  color,
  solid = false,
}: {
  name: IconName;
  size?: number;
  color?: string;
  /** Use the solid variant when one exists (active tab, selected state). */
  solid?: boolean;
}) {
  const { colors } = useTheme();
  const variants: IconComp[] = ICONS[name];
  const Comp = (solid && variants[1]) || variants[0];
  // Icons are decorative; the control that contains them carries the label.
  return <Comp size={size} color={color ?? colors.text} />;
}
