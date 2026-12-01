"use client";

import { FormEvent, useState } from "react";

export function ContactForm() {
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("This form is not connected yet, so your message was not sent.");
  }

  return (
    <form className="landing-form" onSubmit={submit}>
      <label>
        Name
        <input
          type="text"
          name="name"
          autoComplete="name"
          minLength={2}
          maxLength={100}
          required
        />
      </label>
      <label>
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          maxLength={254}
          required
        />
      </label>
      <label>
        Message
        <textarea name="message" rows={5} minLength={10} maxLength={2000} required />
      </label>
      <button className="landing-button landing-button-primary" type="submit">
        Send Message
      </button>
      {message ? <p className="form-feedback" role="status">{message}</p> : null}
    </form>
  );
}

export function NewsletterForm() {
  const [message, setMessage] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("Newsletter sign-up is not enabled yet; no address was saved.");
  }

  return (
    <form className="newsletter-form" onSubmit={submit}>
      <label className="visually-hidden" htmlFor="newsletter-email">
        Email address
      </label>
      <input
        id="newsletter-email"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="Your email address"
        maxLength={254}
        required
      />
      <button className="landing-button landing-button-primary" type="submit">
        Subscribe
      </button>
      {message ? <p className="form-feedback" role="status">{message}</p> : null}
    </form>
  );
}
