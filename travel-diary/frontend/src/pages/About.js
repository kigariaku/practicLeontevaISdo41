import React from "react";
import "./About.css";
import Header from "../components/Header";
import Footer from "../components/Footer";

function About() {
  const isLoggedIn = false;

  return (
    <div className="about-page">
      <Header isLoggedIn={isLoggedIn} />

      {}
      <section className="banner">
        <div className="banner-content">
          <h1>TravelDiary — платформа для путешественников</h1>
          <p className="banner-subtitle">
            Место, где делятся впечатлениями, вдохновляются и планируют новые
            поездки
          </p>
        </div>
      </section>

      {}
      <section className="content">
        <p className="content-text">
          Мы хотим, чтобы каждый мог рассказать свою историю путешествия и найти
          идеи для следующей поездки
        </p>
      </section>

      <Footer />
    </div>
  );
}

export default About;
