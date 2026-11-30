import * as React from "react";

import { zodResolver } from "@hookform/resolvers/zod";
import { render, type RenderResult } from "@testing-library/react";
import {
  FormProvider,
  useForm,
  type DefaultValues,
  type FieldValues,
  type UseFormReturn,
} from "react-hook-form";

import type { z } from "zod";

export interface RenderWithFormProviderOptions<T extends z.ZodType<FieldValues>> {
  schema: T;
  defaultValues: z.infer<T>;
}

export function renderWithFormProvider<T extends z.ZodType<FieldValues>>(
  ui: React.ReactElement,
  options: RenderWithFormProviderOptions<T>,
): RenderResult & { methods: UseFormReturn<z.infer<T>> } {
  const holder: { methods: UseFormReturn<z.infer<T>> | null } = {
    methods: null,
  };

  const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const methods = useForm<z.infer<T>, unknown, z.infer<T>>({
      defaultValues: options.defaultValues as DefaultValues<z.infer<T>>,
      resolver: zodResolver(options.schema as never) as never,
    });

    React.useLayoutEffect(() => {
      holder.methods = methods;
    }, [methods]);

    return <FormProvider {...methods}>{children}</FormProvider>;
  };

  const result = render(<Wrapper>{ui}</Wrapper>);
  if (!holder.methods) {
    throw new Error(
      "[form-test-utils] FormProvider did not mount; the wrapper ref is null. " +
        "This is an internal bug.",
    );
  }
  return Object.assign(result, { methods: holder.methods });
}

export const wrapWithFormProvider = renderWithFormProvider;
