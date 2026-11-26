
import {
  createContext,
  useCallback,
  useEffect,
  useState
} from "react";

import {
  useLocation,
  useNavigate,
  useNavigationType
} from "react-router-dom";

const DashboardNavigationContext = createContext(null);

export function DashboardNavigationProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  const [navigationHistory, setNavigationHistory] = useState(() => ({
    entries: [
      {
        key: location.key,
        pathname: location.pathname
      }
    ],
    index: 0
  }));

  useEffect(() => {
    setNavigationHistory(previous => {
      const existingIndex = previous.entries.findIndex(
        entry => entry.key === location.key
      );

      // Browser Back or Forward
      if (navigationType === "POP") {
        if (existingIndex !== -1) {
          return {
            ...previous,
            index: existingIndex
          };
        }

        return previous;
      }

      // Replace the current entry
      if (navigationType === "REPLACE") {
        const entries = [...previous.entries];

        entries[previous.index] = {
          key: location.key,
          pathname: location.pathname
        };

        return {
          entries,
          index: previous.index
        };
      }

      // Avoid duplicate history entries
      if (existingIndex !== -1) {
        return {
          ...previous,
          index: existingIndex
        };
      }

      // Record a new forward navigation
      const entries = previous.entries.slice(
        0,
        previous.index + 1
      );

      entries.push({
        key: location.key,
        pathname: location.pathname
      });

      return {
        entries,
        index: entries.length - 1
      };
    });
  }, [
    location.key,
    location.pathname,
    navigationType
  ]);

  const goBackToDashboard = useCallback(() => {
    const { entries, index } = navigationHistory;

    let dashboardIndex = -1;

    // Find the most recent Dashboard entry
    for (let i = index; i >= 0; i--) {
      if (entries[i].pathname === "/") {
        dashboardIndex = i;
        break;
      }
    }

    if (dashboardIndex !== -1 && dashboardIndex < index) {
      const stepsBack = index - dashboardIndex;

      navigate(-stepsBack);
      return;
    }

    // Fallback when no Dashboard entry is available
    navigate("/");
  }, [navigationHistory, navigate]);

  return (
    <DashboardNavigationContext.Provider
      value={{ goBackToDashboard }}
    >
      {children}
    </DashboardNavigationContext.Provider>
  );
}

export default DashboardNavigationContext;
