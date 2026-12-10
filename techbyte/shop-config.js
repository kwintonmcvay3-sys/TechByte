// Affiliate links for the "Where to buy" page. Leave a value empty to send plain links (no commission).
// amazon:  your Amazon Associates tracking ID, like "techbyte-20". It is added to every Amazon link.
// newegg / bestbuy / microcenter: a deep-link template from that store's affiliate network, with {url}
//   where the product link goes, for example "https://click.linksynergy.com/deeplink?id=ABC&mid=44583&murl={url}".
// When any of these is set, the site shows a plain "we may earn a commission" note next to the links (required).
window.TB_SHOPS = { amazon: "", newegg: "", bestbuy: "", microcenter: "" };

// Payment links for the Services page (for example Stripe Payment Links, https://buy.stripe.com/...).
// Leave a value empty and customers send a request instead; you reply by email with a payment link.
// build_plan: the $35 plan. shop_setup: the $99 TechByte Shop setup.
window.TB_PAY = { build_plan: "", shop_setup: "" };

// Email alert for each new service request, sent through FormSubmit (formsubmit.co, free, no account).
// Use the private string FormSubmit emails you after you confirm (not your email address), so your address is not public.
// Leave empty to turn alerts off; requests still show on the admin page.
window.TB_ALERT = "";
