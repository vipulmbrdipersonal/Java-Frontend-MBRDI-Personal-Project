
import { CarFront, Activity, ShieldCheck, Radio } from "lucide-react";
import "../styles/AboutPage.css";

const features = [
  {
    icon: CarFront,
    title: "Vehicle Management",
    description:
      "Manage your registered vehicles and access your vehicle information.",
  },
  {
    icon: Activity,
    title: "Live Telemetry",
    description:
      "Monitor connected vehicle data and access available telemetry information.",
  },
  {
    icon: ShieldCheck,
    title: "Vehicle Health",
    description:
      "Review vehicle health information and monitor reported alerts.",
  },
  {
    icon: Radio,
    title: "Connected Intelligence",
    description:
      "Connect vehicle services through a unified vehicle intelligence platform.",
  },
];

export default function AboutPage() {
  return (
    <div className="dashboard-page about-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">ABOUT THE PLATFORM</span>
          <h1>About Mercedes-Benz</h1>
          <p>
            Discover the connected vehicle intelligence experience.
          </p>
        </div>
      </div>

      <section className="dashboard-section">
        <div className="about-intro-card">
          <div className="about-brand-mark">
            <img
              src="/assets/images/mercedes-logo.svg"
              alt="Mercedes-Benz"
            />
          </div>

          <span className="eyebrow">VEHICLE INTELLIGENCE</span>
          <h2>Connected. Intelligent. In Control.</h2>

          <p>
            Mercedes-Benz Vehicle Intelligence is a connected vehicle
            monitoring platform designed to bring vehicle information,
            telemetry, health monitoring and notifications together
            in one place.
          </p>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">PLATFORM CAPABILITIES</span>
            <h2>What you can do</h2>
          </div>
        </div>

        <div className="about-feature-grid">
          {features.map(({ icon: Icon, title, description }) => (
            <article className="about-feature-card" key={title}>
              <div className="about-feature-icon">
                <Icon size={22} />
              </div>

              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="about-footer">
        <span>Mercedes-Benz Vehicle Intelligence</span>
        <span>Connected Vehicle Platform</span>
      </div>
    </div>
  );
}
