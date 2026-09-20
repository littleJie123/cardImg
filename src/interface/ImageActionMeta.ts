export default interface ImageActionMeta{
	/**
	 * 界面显示的文本
	 */
	label:string;
	/**
	 * 从组件读取的值，最后
	 */
	name:string

	/**
	 * 默认值
	 */
	defValue?:any;

	/**
	 * 组件类型，如果为空则是一个input输入组件
	 */
	controlType?:'input'|'file'|'folder'|'checkbox'

	/**
	 * 组件的参数，checkboxGroup之类的组件可能会用到
	 */
	controlParam?:any;


	/**
	 * 值的类型，传给ImageAction的
	 */
	valueType?:'string'|'number';

	/**不可空 */
	notNull?:boolean;

}