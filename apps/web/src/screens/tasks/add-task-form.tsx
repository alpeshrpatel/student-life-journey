import { zodResolver } from "@hookform/resolvers/zod";
import { type JSX, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { isRateLimited, useCreateTask } from "../../lib/mutations/use-create-task.js";
import { Button } from "../../ui/button.js";
import { Input } from "../../ui/input.js";
import { useToast } from "../../ui/toast.js";

/** Title rule of `CreateTaskRequestSchema`, with copy keys for the messages. */
const FormSchema = z.object({
  title: z.string().trim().min(3, "add.tooShort").max(80, "add.tooLong"),
});
type FormValues = z.infer<typeof FormSchema>;

export interface AddTaskFormProps {
  onClose: () => void;
}

/** Inline "Add task" form: one field, Save and Cancel (07 §2.5). */
export function AddTaskForm({ onClose }: AddTaskFormProps): JSX.Element {
  const { t } = useTranslation("tasks");
  const toast = useToast();
  const create = useCreateTask();
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: { title: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const { ref: registerRef, ...titleField } = form.register("title");
  const input = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    input.current?.focus();
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    create.mutate(
      { body: { title: values.title }, idempotencyKey },
      {
        onSuccess: () => {
          setIdempotencyKey(crypto.randomUUID());
          toast.show(t("add.added"));
          onClose();
        },
      },
    );
  });

  const fieldError = form.formState.errors.title?.message;
  const serverError =
    create.error === null ? null : isRateLimited(create.error) ? t("add.limit") : t("add.failed");
  const error = fieldError === undefined ? serverError : t(fieldError);
  const id = "add-task-title";

  return (
    <form
      noValidate
      aria-label={t("add.formLabel")}
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-col gap-2 border-b border-rule pb-4"
    >
      <label htmlFor={id} className="sr-only">
        {t("add.label")}
      </label>
      <Input
        id={id}
        type="text"
        autoComplete="off"
        placeholder={t("add.placeholder")}
        invalid={error !== null}
        aria-describedby={error === null ? undefined : `${id}-error`}
        {...titleField}
        ref={(el) => {
          registerRef(el);
          input.current = el;
        }}
      />
      {error === null ? null : (
        <p id={`${id}-error`} role="alert" className="text-small text-on-urgent">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" loading={create.isPending} loadingLabel={t("add.saving")}>
          {t("add.save")}
        </Button>
        <Button type="button" variant="secondary" onClick={onClose}>
          {t("add.cancel")}
        </Button>
      </div>
    </form>
  );
}
