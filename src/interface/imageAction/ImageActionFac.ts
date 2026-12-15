import { ImageAction } from "../ImageAction";
import ReadImageFile from "./ReadImageFile";
import ReadImageDirectory from "./ReadImageDirectory";
import SaveImageFile from "./SaveImageFile";
import ToPng from "./ToPng";
import MakeTransparent from "./MakeTransparent";
import FeatherTransparent from "./FeatherTransparent";
import SplitImage from "./SplitImage";
import ScaleImage from "./ScaleImage";
import CropImage from "./CropImage";
import CropTransparent from "./CropTransparent";

export default class ImageActionFac {
  private static getActionClasses(): (new () => ImageAction)[] {
    return [
      ReadImageFile,
      ReadImageDirectory,
      SaveImageFile,
      ToPng,
      MakeTransparent,
      FeatherTransparent,
      SplitImage,
      ScaleImage,
      CropImage,
      CropTransparent,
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
