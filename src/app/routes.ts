import { createBrowserRouter } from "react-router";
import Root from "./components/Root";
import Home from "./components/Home";
import CourseSelect from "./components/CourseSelect";
import CourseStage from "./components/CourseStage";
import CourseBattle from "./components/CourseBattle";
import CourseComplete from "./components/CourseComplete";
import AllComplete from "./components/AllComplete";
import EditorPage from "./editor/EditorPage";

export const router = createBrowserRouter([
  {
    path: "/editor/*",
    Component: EditorPage,
  },
  {
    path: "/",
    Component: Root,
    children: [
      { index: true, Component: Home },
      { path: "select", Component: CourseSelect },
      { path: "course/:courseId/stage/:stageId", Component: CourseStage },
      { path: "course/:courseId/battle/:battleId", Component: CourseBattle },
      { path: "course/:courseId/complete", Component: CourseComplete },
      { path: "all-complete", Component: AllComplete },
      { path: "*", Component: Home },
    ],
  },
]);
