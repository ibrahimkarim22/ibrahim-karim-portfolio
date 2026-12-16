import WhackaModal from "../WhackaModal";
import KrispyModal from "../KrispyModal";
import HeyYouModal from "../HeyYouModal";
import BardModal from "../BardModal";
import ThisPortfolioModal from "../ThisPortfolioModal";
import KanbanBoardModal from "../KanbanBoardModal";

export const PROJECTS = [
  {
    id: "heyyou",
    name: "HeyYou",
    description: "Location & Chat",
    technologies: ["JavaScript", "React Native", "Android Studio", "Socket.io", "MongoDB", "Node.js", "Docker", "Google Cloud"],
    ModalComponent: HeyYouModal,
  },
  {
    id: "bard",
    name: "BARD",
    description: "Shakespeare Reader",
    technologies: ["JavaScript", "React Native", "Android Studio", "Redux", "Firebase", "Firestore"],
    ModalComponent: BardModal,
  },
  {
    id: "thisportfolio",
    name: "Portfolio",
    description: "This Portfolio",
    technologies: ["JavaScript", "React", "Firebase", "SCSS", "Blender 3D", "React Three Fiber"],
    ModalComponent: ThisPortfolioModal,
  },
  {
    id: "krispy",
    name: "KRISPY",
    description: "Streaming Service",
    technologies: ["JavaScript", "React", "Firebase Authentication", "Cloud Firestore", "HLS.js", "CSS"],
    ModalComponent: KrispyModal,
  },
  {
    id: "kanban",
    name: "TUH-DOO",
    description: "Christmas tree task manager",
    technologies: ["JavaScript", "React", "SCSS", "Firebase", "Firestore"],
    ModalComponent: KanbanBoardModal,
  },
  {
    id: "whackamole",
    name: "Whack a Mole",
    description: "Online Game",
    technologies: ["JavaScript", "HTML", "SCSS"],
    ModalComponent: WhackaModal,
  },
];

export function getProjectById(projectId) {
  if (typeof projectId !== "string" || !projectId) return null;

  return PROJECTS.find(({ id }) => id === projectId.toLowerCase()) || null;
}
