"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  defaultSubmitVerifyEmailDeps,
  submitVerifyEmail,
  type SubmitVerifyEmailDeps,
  type VerifyEmailPayload,
  type VerifySubmitResult,
} from "./verify-email-submit";

import type { VerifyEmailErrorKind } from "@/features/auth/errors/verify-email-error-mapper";

export type UseVerifyEmailState =
  | { status: "idle" }
  | { status: "pending" }
  | { status: "done" }
  | { status: "error"; errorKind: VerifyEmailErrorKind };

export interface UseVerifyEmail {
  state: UseVerifyEmailState;
  submit: (payload: VerifyEmailPayload) => Promise<VerifySubmitResult>;
  reset: () => void;
}

const initialState: UseVerifyEmailState = { status: "idle" };

export function useVerifyEmail(
  deps: SubmitVerifyEmailDeps = defaultSubmitVerifyEmailDeps,
): UseVerifyEmail {
  const [state, setState] = useState<UseVerifyEmailState>(initialState);
  const inFlightRef = useRef<Promise<VerifySubmitResult> | null>(null);

  useEffect(() => {
    return () => {
      inFlightRef.current = null;
    };
  }, []);

  const submit = useCallback(
    (payload: VerifyEmailPayload): Promise<VerifySubmitResult> => {
      if (inFlightRef.current) {
        return inFlightRef.current;
      }

      setState({ status: "pending" });

      const promise = submitVerifyEmail(payload, deps).then((result) => {
        inFlightRef.current = null;
        if (result.kind === "done") {
          setState({ status: "done" });
        } else {
          setState({
            status: "error",
            errorKind: result.errorKind,
          });
        }
        return result;
      });

      inFlightRef.current = promise;
      return promise;
    },
    [deps],
  );

  const reset = useCallback(() => {
    inFlightRef.current = null;
    setState(initialState);
  }, []);

  return { state, submit, reset };
}
