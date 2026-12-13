import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const Callback = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setAuthenticated } = useAuth();
  const code = searchParams.get("code");
  const [status, setStatus] = useState(
    code ? "Loading..." : "No code found in URL.",
  );

  useEffect(() => {
    if (!code) return;

    fetch(`/api/auth/callback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    })
      .then((res) => {
        if (res.ok) {
          setStatus("Success! Redirecting...");
          setAuthenticated(true);
          setTimeout(() => navigate("/dashboard"), 2000);
        } else {
          setStatus("Authentication failed.");
        }
      })
      .catch((err) => {
        console.error(err);
        setStatus("Error communicating with backend.");
      });
  }, [code, navigate, setAuthenticated]);

  return <div>{status}</div>;
};

export default Callback;
