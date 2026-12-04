import { lazy, Suspense, useLayoutEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import FlagshipProgram from "./pages/FlagshipProgram";
import { flagshipPrograms } from "./data/flagshipPrograms";

import Home from "./pages/Home";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import Members from "./pages/Members";
import Projects from "./pages/Projects";
import Podcasts from "./pages/Podcasts";
import PodcastDetail from "./pages/PodcastDetail";
import Blogs from "./pages/Blogs";
import BlogDetail from "./pages/BlogDetail";
import AdminLogin from "./pages/AdminLogin";
import ProtectedRoute from "./components/ProtectedRoute";
import Inductions from "./pages/Inductions";

import DesktopIcons from "./components/desktop/DesktopIcons";
import Taskbar from "./components/desktop/Taskbar";
import BootIntro, { shouldPlayIntro } from "./components/desktop/BootIntro";
import Contact from "./pages/Contact";
import PhoneAppBar from "./components/phone/PhoneAppBar";
import PhoneDock from "./components/phone/PhoneDock";
import { useIsPhone } from "./hooks/useIsPhone";

const Dashboard = lazy(() => import("./pages/Dashboard"));

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const App = () => {
  const [isBooting, setIsBooting] = useState(shouldPlayIntro);
  const isPhone = useIsPhone();
  const { pathname } = useLocation();
  const isPhoneApp = isPhone && pathname !== "/";

  return (
    <div
      className={isPhone ? "phone-ui" : undefined}
      data-phone-app={isPhoneApp || undefined}
    >
      <ScrollToTop />
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {isBooting && (
        <BootIntro compact={isPhone} onDone={() => setIsBooting(false)} />
      )}

      {isPhoneApp && <PhoneAppBar />}

      <div className="desk-shell">
        {!isPhone && <DesktopIcons />}

        <main id="main" className="desk-stage" tabIndex={-1}>
          <Suspense fallback={<p className="win win-body">Opening window…</p>}>
            <Routes>
              {/* Issue #18: Flagship Program Pages */}
              <Route
                path="/programs/hacksummer"
                element={
                  <FlagshipProgram program={flagshipPrograms.hacksummer} />
                }
              />

              <Route
                path="/programs/code-till-sehri"
                element={
                  <FlagshipProgram program={flagshipPrograms.codeTillSehri} />
                }
              />

              <Route
                path="/programs/micathon"
                element={
                  <FlagshipProgram program={flagshipPrograms.micathon} />
                }
              />

              <Route path="/" element={<Home />} />
              <Route path="/inductions" element={<Inductions />} />
              <Route path="/waiting-list" element={<Inductions />} />
              <Route path="/inductions-waiting-list" element={<Inductions />} />
              <Route path="/events" element={<Events />} />
              <Route path="/events/:idOrSlug" element={<EventDetail />} />
              <Route path="/members" element={<Members />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/podcasts" element={<Podcasts />} />
              <Route path="/podcasts/:id" element={<PodcastDetail />} />
              <Route path="/blogs" element={<Blogs />} />
              <Route path="/blogs/:idOrSlug" element={<BlogDetail />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/admin/login" element={<AdminLogin />} />

              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </main>
      </div>

      {isPhone ? <PhoneDock /> : <Taskbar />}
    </div>
  );
};

export default App;
