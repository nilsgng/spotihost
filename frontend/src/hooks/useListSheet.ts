import { useLocation, useNavigate, useSearchParams } from "react-router-dom";

export const useListSheet = (param = "list") => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const open = (key: string) => {
    const next = new URLSearchParams(params);
    next.set(param, key);
    setParams(next, { state: { sheet: true } });
  };

  const close = () => {
    if ((location.state as { sheet?: boolean } | null)?.sheet) {
      navigate(-1);
      return;
    }
    const next = new URLSearchParams(params);
    next.delete(param);
    setParams(next, { replace: true });
  };

  return { active: params.get(param), open, close };
};
