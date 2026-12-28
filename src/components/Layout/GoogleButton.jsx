import { FcGoogle } from "react-icons/fc";
export default function GoogleButton({onClick,disabled}) {
  return <button className="ws-button ws-button--secondary cv-google-button" type="button" disabled={disabled} onClick={onClick}><FcGoogle aria-hidden="true" size={22}/> Continue with Google</button>;
}
