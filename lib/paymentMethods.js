// Crypto methods customers can pay with. Safe to import on client and server (no secrets here).
// A method only shows at checkout when its wallet address is set in the environment (see getPaymentAccounts).
export const CRYPTO_METHODS = {
  USDT_BEP20: {
    label: "USDT (BEP20)",
    coin: "USDT",
    network: "BNB Smart Chain (BEP20)",
    envKey: "PAYMENT_USDT_BEP20_ADDRESS",
    explorer: "https://bscscan.com/tx/",
  },
  USDT_TRC20: {
    label: "USDT (TRC20)",
    coin: "USDT",
    network: "Tron (TRC20)",
    envKey: "PAYMENT_USDT_TRC20_ADDRESS",
    explorer: "https://tronscan.org/#/transaction/",
  },
  USDT_ERC20: {
    label: "USDT (ERC20)",
    coin: "USDT",
    network: "Ethereum (ERC20)",
    envKey: "PAYMENT_USDT_ERC20_ADDRESS",
    explorer: "https://etherscan.io/tx/",
  },
};

export const CRYPTO_METHOD_KEYS = Object.keys(CRYPTO_METHODS);

// Pseudo-method for the checkout: pay any other way by chatting with the admin on WhatsApp.
export const OTHER_METHOD = "OTHER";

export function explorerLink(method, txHash) {
  const base = CRYPTO_METHODS[method]?.explorer;
  if (!base || !/^[A-Za-z0-9]{20,100}$/.test(String(txHash || ""))) return "";
  return `${base}${txHash}`;
}

/** wa.me link; `number` is digits with country code, e.g. 966549357534. */
export function whatsappLink(number, text = "") {
  const digits = String(number || "").replace(/\D/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

const usd = (value) => `$${(Number(value) || 0).toFixed(2)}`;

/** "Other" payment method: the customer asks the admin how to pay. */
export function payFeesMessage({ productName, amount, username, couponCode }) {
  return [
    "Assalam o Alaikum MMH Team,",
    `I want to pay fees for: ${productName}`,
    `Amount: ${usd(amount)}`,
    username ? `Username: ${username}` : "",
    couponCode ? `Referral coupon: ${couponCode}` : "",
    "Please share how I can pay.",
  ].filter(Boolean).join("\n");
}

/** Customer asks the admin to verify a submitted payment faster. */
export function verifyPaymentMessage({ orderNumber, productName, amount, paymentMethod, transactionId, username }) {
  return [
    "Assalam o Alaikum MMH Team,",
    "I have paid and submitted my payment screenshot. Please verify my payment.",
    `Order: ${orderNumber}`,
    `Product: ${productName}`,
    `Amount: ${usd(amount)} via ${CRYPTO_METHODS[paymentMethod]?.label || paymentMethod}`,
    transactionId ? `TxID: ${transactionId}` : "",
    username ? `Username: ${username}` : "",
    "Screenshot attached.",
  ].filter(Boolean).join("\n");
}
