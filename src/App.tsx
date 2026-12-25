import { useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import Home from "./pages/Home/Home";
import Search from "./pages/Search/Search";
import Board from "./pages/Board/Board";
import SeatSelection from "./pages/SeatSelection/SeatSelection";
import Passengers from "./pages/Passengers/Passengers";
import Payment from "./pages/Payment/Payment";
import Login from "./pages/Login/Login";
import FAQ from "./pages/FAQ/FAQ";
import Register from "./pages/Auth/Register";
import ForgotPassword from "./pages/Auth/ForgotPassword";
import About from "./pages/About/About";
import Account from "./pages/Account/Account";
import Destination from "./pages/Destination/Destination";

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView();
        return;
      }
    }

    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

function App() {
  return (
    <GoogleOAuthProvider clientId={googleClientId}>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/board" element={<Board />} />
          <Route path="/seats" element={<SeatSelection />} />
          <Route path="/passengers" element={<Passengers />} />
          <Route path="/payment" element={<Payment />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/about" element={<About />} />
          <Route path="/account" element={<Account />} />
          <Route path="/destinations/:slug" element={<Destination />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </GoogleOAuthProvider>
  );
}

export default App;