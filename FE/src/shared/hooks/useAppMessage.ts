import { App, type FormProps } from "antd";

type OnFinishFailedArg = Parameters<NonNullable<FormProps["onFinishFailed"]>>[0];

const useAppMessage = () => {
  const { message } = App.useApp();

  const showFormErrorMessages = (errorInfo: OnFinishFailedArg, duration = 5) => {
    const errorMessages = Array.from(
      new Set(errorInfo.errorFields.flatMap((field) => field.errors)),
    );
    console.log({ errorMessages });

    if (errorMessages.length === 0) return;

    message.error({
      content: errorMessages.join(", "),
      duration,
    });
  };

  return {
    message,
    showFormErrorMessages,
  };
};

export default useAppMessage;
