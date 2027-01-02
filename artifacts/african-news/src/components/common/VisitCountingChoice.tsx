import { useState } from "react";
import { isCounted, setCounted } from "@/lib/visitCounting";

export function VisitCountingChoice() {
  const [counted, setState] = useState(isCounted);
  const [failed, setFailed] = useState(false);

  const change = () => {
    const saved = setCounted(!counted);
    setFailed(!saved);
    if (saved) setState(!counted);
  };

  return (
    <>
      <p role="status">
        {failed
          ? "Your browser does not let this site save your choice. Allow site storage and try again."
          : counted
            ? "Your visits in this browser are counted."
            : "Your visits in this browser are not counted."}
      </p>
      <p>
        <button className="an-page-button" type="button" onClick={change}>
          {counted ? "Stop counting my visits" : "Count my visits"}
        </button>
      </p>
    </>
  );
}
