import { useId, useState } from "react";
import { Link } from "wouter";
import { apiUrl } from "@/lib/apiUrl";

type Status = "idle" | "submitting" | "done" | "error";

const CONNECTION_ERROR = "We could not reach the site. Check your connection and try again.";
const SERVER_ERROR = "We could not subscribe you because of a problem on our side. Try again later.";

// One sign-up form for the sidebar and the footer. It says what we do with the
// address, links to the privacy page, shows the outcome of the request, and
// keeps the typed address after a failure so the reader can retry.
interface NewsletterFormProps {
  // The sidebar sits under an h2 section, the footer is a top-level section,
  // so each caller says which level keeps the heading outline in order.
  headingLevel?: "h2" | "h3";
}

export function NewsletterForm({ headingLevel: Heading = "h3" }: NewsletterFormProps = {}) {
  const inputId = useId();
  const messageId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [subscribedAs, setSubscribedAs] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    if (!address) return;
    setStatus("submitting");
    setError("");
    try {
      const res = await fetch(apiUrl("/api/newsletter/subscribe"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address }),
      });
      if (!res.ok) {
        setError(
          res.status === 400
            ? "Enter a valid email address."
            : res.status === 429
              ? "Too many attempts. Wait a few minutes and try again."
              : SERVER_ERROR,
        );
        setStatus("error");
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { emailSent?: boolean };
      setEmailSent(body.emailSent === true);
      setSubscribedAs(address);
      setEmail("");
      setStatus("done");
    } catch {
      setError(CONNECTION_ERROR);
      setStatus("error");
    }
  };

  return (
    <div>
      <Heading className="an-nl-title">Newsletter</Heading>
      <p className="an-nl-blurb">
        Join the mailing list. We store your email address to contact you about African News Feed, and every email has an unsubscribe link.
      </p>
      {/* No email is sent to an address that is already on the list, or when
          sending fails. The second message is true in both cases. */}
      {status === "done" ? (
        <p className="an-nl-status" role="status">
          {emailSent
            ? `Thank you for subscribing. We have sent a welcome email to ${subscribedAs}. If you cannot see it in a few minutes, look in your spam folder.`
            : `Thank you for subscribing. ${subscribedAs} is on our mailing list.`}
        </p>
      ) : (
        <form className="an-nl-form" onSubmit={submit}>
          <label className="an-nl-label" htmlFor={inputId}>Email address</label>
          <input
            id={inputId}
            className="an-nl-input"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            aria-invalid={status === "error"}
            aria-describedby={status === "error" ? messageId : undefined}
          />
          {status === "error" && (
            <p id={messageId} className="an-nl-error" role="alert">{error}</p>
          )}
          <button className="an-nl-button" type="submit" disabled={status === "submitting"}>
            {status === "submitting" ? "Subscribing…" : "Subscribe"}
          </button>
        </form>
      )}
      <p className="an-nl-note">
        We use your address as described in our <Link href="/privacy">Privacy page</Link>.
      </p>
    </div>
  );
}
