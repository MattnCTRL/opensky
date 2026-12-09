import { initBotId } from "botid/client/core";

// Server actions post to the page they are invoked from. These are the pages
// whose actions call checkBotId(): account creation and reset requests.
initBotId({
  protect: [
    { path: "/signin", method: "POST" },
    { path: "/forgot-password", method: "POST" },
  ],
});
