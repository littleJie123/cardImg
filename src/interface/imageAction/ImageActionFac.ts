import { ImageAction } from "../ImageAction";
import ReadImageFile from "../../domain/ReadImageFile";
import ReadImageDirectory from "../../domain/ReadImageDirectory";
import SaveImageFile from "../../domain/SaveImageFile";

export default class ImageActionFac {
  private static getActionClasses(): (new () => ImageAction)[] {
    return [
      ReadImageFile,
      ReadImageDirectory,
      SaveImageFile,
    ];
  }

  static getImageByKey(key: string): ImageAction | null {
    const actionClass = this.getActionClasses().find(
      (ActionClass) => new ActionClass().getKey() === key
    );
    return actionClass ? new actionClass() : null;
  }

  static getAll(): ImageAction[] {
    return this.getActionClasses().map((ActionClass) => new ActionClass());
  }
}
